import type { Card, Deck, Review } from '../domain/types';
import { getDb } from './db';
import type { Snapshot } from './repo';
import { IMPORT_SCHEMA_VERSION, type ImportBundle, type ImportParseResult, parseImport } from './schema';

export type ConflictResolution = 'keep-local' | 'use-imported';

export interface EntityConflict {
  id: string;
  kind: 'deck' | 'card';
  label: string;
  differences: string[];
  localUpdatedAt: string;
  importedUpdatedAt: string;
}

export interface MergePlan {
  decksToAdd: Deck[];
  cardsToAdd: Card[];
  reviewsToAdd: Review[];
  decksToReplace: Deck[];
  cardsToReplace: Card[];
  conflicts: EntityConflict[];
  unresolvedConflictIds: string[];
  skipped: { decks: number; cards: number; reviews: number };
}

export interface ExportEnvelope {
  schemaVersion: number;
  exportedAt: string;
  app: string;
  decks: Deck[];
  cards: Card[];
  reviews: Review[];
}

export function buildExportEnvelope(snapshot: Snapshot, now: Date): ExportEnvelope {
  return {
    schemaVersion: IMPORT_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    app: 'lernsprint-pwa',
    decks: [...snapshot.decks].sort((a, b) => a.name.localeCompare(b.name)),
    cards: [...snapshot.cards].sort((a, b) => a.id.localeCompare(b.id)),
    reviews: [...snapshot.reviews].sort((a, b) => a.reviewedAt.localeCompare(b.reviewedAt)),
  };
}

export function serializeExport(snapshot: Snapshot, now: Date): string {
  return `${JSON.stringify(buildExportEnvelope(snapshot, now), null, 2)}\n`;
}

export function exportFileName(now: Date): string {
  const stamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `lernsprint-export-${stamp}.json`;
}

const sameTags = (a: string[], b: string[]): boolean => {
  if (a.length !== b.length) return false;
  const left = [...a].map((tag) => tag.toLowerCase()).sort();
  const right = [...b].map((tag) => tag.toLowerCase()).sort();
  return left.every((tag, index) => tag === right[index]);
};

function deckDifferences(local: Deck, imported: Deck): string[] {
  const differences: string[] = [];
  if (local.name !== imported.name) differences.push('name');
  if (local.locale !== imported.locale) differences.push('locale');
  return differences;
}

function cardDifferences(local: Card, imported: Card): string[] {
  const differences: string[] = [];
  if (local.deckId !== imported.deckId) differences.push('deckId');
  if (local.front !== imported.front) differences.push('front');
  if (local.back !== imported.back) differences.push('back');
  if (!sameTags(local.tags, imported.tags)) differences.push('tags');
  if (local.intervalDays !== imported.intervalDays) differences.push('intervalDays');
  if (local.dueAt !== imported.dueAt) differences.push('dueAt');
  return differences;
}

/**
 * Merge by id (page 13):
 *  - ids that exist only in the file are added,
 *  - ids whose content is identical are skipped,
 *  - ids whose content differs become explicit conflicts, resolved one by one by the user.
 * Reviews are an append-only log, so an identical id is always treated as already present.
 */
export function planMerge(
  local: Snapshot,
  incoming: ImportBundle,
  resolutions: Record<string, ConflictResolution> = {},
): MergePlan {
  const localDecks = new Map(local.decks.map((deck) => [deck.id, deck]));
  const localCards = new Map(local.cards.map((card) => [card.id, card]));
  const localReviewIds = new Set(local.reviews.map((review) => review.id));

  const plan: MergePlan = {
    decksToAdd: [],
    cardsToAdd: [],
    reviewsToAdd: [],
    decksToReplace: [],
    cardsToReplace: [],
    conflicts: [],
    unresolvedConflictIds: [],
    skipped: { decks: 0, cards: 0, reviews: 0 },
  };

  for (const importedDeck of incoming.decks) {
    const existing = localDecks.get(importedDeck.id);
    if (!existing) {
      plan.decksToAdd.push(importedDeck);
      continue;
    }
    const differences = deckDifferences(existing, importedDeck);
    if (differences.length === 0) {
      plan.skipped.decks += 1;
      continue;
    }
    plan.conflicts.push({
      id: importedDeck.id,
      kind: 'deck',
      label: importedDeck.name,
      differences,
      localUpdatedAt: existing.updatedAt,
      importedUpdatedAt: importedDeck.updatedAt,
    });
    const resolution = resolutions[importedDeck.id];
    if (resolution === 'use-imported') plan.decksToReplace.push(importedDeck);
    else if (resolution === 'keep-local') plan.skipped.decks += 1;
    else plan.unresolvedConflictIds.push(importedDeck.id);
  }

  for (const importedCard of incoming.cards) {
    const existing = localCards.get(importedCard.id);
    if (!existing) {
      plan.cardsToAdd.push(importedCard);
      continue;
    }
    const differences = cardDifferences(existing, importedCard);
    if (differences.length === 0) {
      plan.skipped.cards += 1;
      continue;
    }
    plan.conflicts.push({
      id: importedCard.id,
      kind: 'card',
      label: importedCard.front,
      differences,
      localUpdatedAt: existing.updatedAt,
      importedUpdatedAt: importedCard.updatedAt,
    });
    const resolution = resolutions[importedCard.id];
    if (resolution === 'use-imported') plan.cardsToReplace.push(importedCard);
    else if (resolution === 'keep-local') plan.skipped.cards += 1;
    else plan.unresolvedConflictIds.push(importedCard.id);
  }

  for (const importedReview of incoming.reviews) {
    if (localReviewIds.has(importedReview.id)) {
      plan.skipped.reviews += 1;
      continue;
    }
    plan.reviewsToAdd.push(importedReview);
  }

  return plan;
}

export interface ApplyResult {
  added: number;
  replaced: number;
  skipped: number;
}

/**
 * Applies a merge plan in ONE IndexedDB transaction and re-checks every id
 * reference inside it. Any problem aborts the transaction, so an import can
 * never leave a partial write behind (LS-A3).
 */
export async function applyMergePlan(plan: MergePlan): Promise<ApplyResult> {
  if (plan.unresolvedConflictIds.length > 0) {
    throw new Error('Unresolved merge conflicts');
  }
  const db = await getDb();
  const tx = db.transaction(['decks', 'cards', 'reviews'], 'readwrite');
  const deckStore = tx.objectStore('decks');
  const cardStore = tx.objectStore('cards');
  const reviewStore = tx.objectStore('reviews');

  const deckIds = new Set<string>(await deckStore.getAllKeys());
  const cardIds = new Set<string>(await cardStore.getAllKeys());

  try {
    for (const deck of plan.decksToAdd) {
      if (deckIds.has(deck.id)) throw new Error(`Deck already exists: ${deck.id}`);
      await deckStore.add(deck);
      deckIds.add(deck.id);
    }
    for (const deck of plan.decksToReplace) {
      if (!deckIds.has(deck.id)) throw new Error(`Deck to replace is missing: ${deck.id}`);
      await deckStore.put(deck);
    }
    for (const card of plan.cardsToAdd) {
      if (!deckIds.has(card.deckId)) throw new Error(`Card references unknown deck: ${card.id}`);
      if (cardIds.has(card.id)) throw new Error(`Card already exists: ${card.id}`);
      await cardStore.add(card);
      cardIds.add(card.id);
    }
    for (const card of plan.cardsToReplace) {
      if (!deckIds.has(card.deckId)) throw new Error(`Card references unknown deck: ${card.id}`);
      if (!cardIds.has(card.id)) throw new Error(`Card to replace is missing: ${card.id}`);
      await cardStore.put(card);
    }
    for (const review of plan.reviewsToAdd) {
      if (!cardIds.has(review.cardId)) throw new Error(`Review references unknown card: ${review.id}`);
      await reviewStore.add(review);
    }
    await tx.done;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      /* already aborted */
    }
    await tx.done.catch(() => undefined);
    throw error;
  }

  return {
    added: plan.decksToAdd.length + plan.cardsToAdd.length + plan.reviewsToAdd.length,
    replaced: plan.decksToReplace.length + plan.cardsToReplace.length,
    skipped: plan.skipped.decks + plan.skipped.cards + plan.skipped.reviews,
  };
}

export function readImportFile(text: string, byteSize: number): ImportParseResult {
  return parseImport(text, byteSize);
}
