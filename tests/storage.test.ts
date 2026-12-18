import { describe, expect, it } from 'vitest';
import { loadSnapshot, gradeCard, createDeck, createCard, deleteDeck, deleteCard } from '../src/storage/repo';
import { applyMergePlan, planMerge, serializeExport } from '../src/storage/transfer';
import { parseImport } from '../src/storage/schema';
import type { ImportBundle } from '../src/storage/schema';
import { SAMPLE_CARDS, SAMPLE_DECK_NAME } from '../src/domain/sample-deck';

const NOW = new Date('2026-12-18T08:00:00.000Z');
const NOW_ISO = NOW.toISOString();

async function emptyDeck(name = 'Test deck') {
  const deck = await createDeck({ name, locale: 'de' }, NOW);
  return deck;
}

function bundleFrom(json: string): ImportBundle {
  const parsed = parseImport(json, Buffer.byteLength(json, 'utf8'));
  if (!parsed.ok) throw new Error(`fixture invalid: ${JSON.stringify(parsed.failure)}`);
  return parsed.bundle;
}

describe('IndexedDB storage (integration)', () => {
  it('seeds the 30-card demo deck exactly once, on first open', async () => {
    const first = await loadSnapshot();
    const sample = first.decks.find((deck) => deck.name === SAMPLE_DECK_NAME);
    expect(sample).toBeDefined();
    expect(first.cards).toHaveLength(SAMPLE_CARDS.length);
    expect(SAMPLE_CARDS).toHaveLength(30);
    expect(first.settings.locale).toBe('de');

    const second = await loadSnapshot();
    expect(second.decks).toHaveLength(1);
    expect(second.cards).toHaveLength(30);
  });

  it('writes the card update and the review in one transaction', async () => {
    const deck = await emptyDeck();
    const card = await createCard({ deckId: deck.id, front: 'der Port', back: 'the port', tags: ['netzwerk'] }, NOW);

    const result = await gradeCard(card.id, 'good', NOW);

    expect(result.card.intervalDays).toBe(1);
    expect(result.card.dueAt).toBe('2026-12-19T08:00:00.000Z');
    expect(result.review.previousInterval).toBe(0);
    expect(result.review.nextInterval).toBe(1);
    expect(result.review.rating).toBe('good');

    const snapshot = await loadSnapshot();
    const storedCard = snapshot.cards.find((item) => item.id === card.id);
    const storedReview = snapshot.reviews.find((item) => item.id === result.review.id);
    expect(storedCard?.intervalDays).toBe(1);
    expect(storedReview?.cardId).toBe(card.id);
  });

  it('does not write anything when grading an unknown card', async () => {
    const deck = await emptyDeck();
    await createCard({ deckId: deck.id, front: 'a', back: 'b', tags: [] }, NOW);
    const before = await loadSnapshot();

    await expect(gradeCard('missing-card', 'good', NOW)).rejects.toThrow(/Unknown card/);

    const after = await loadSnapshot();
    expect(after.reviews).toHaveLength(before.reviews.length);
    expect(after.cards).toHaveLength(before.cards.length);
  });

  it('deletes a deck with its cards and reviews in one transaction', async () => {
    const deck = await emptyDeck('Zu löschen');
    const keep = await emptyDeck('Bleibt');
    const card = await createCard({ deckId: deck.id, front: 'x', back: 'y', tags: [] }, NOW);
    const keptCard = await createCard({ deckId: keep.id, front: 'x', back: 'y', tags: [] }, NOW);
    await gradeCard(card.id, 'good', NOW);
    await gradeCard(keptCard.id, 'good', NOW);

    await deleteDeck(deck.id);

    const snapshot = await loadSnapshot();
    expect(snapshot.decks.some((item) => item.id === deck.id)).toBe(false);
    expect(snapshot.decks.some((item) => item.id === keep.id)).toBe(true);
    expect(snapshot.cards.some((item) => item.id === card.id)).toBe(false);
    expect(snapshot.cards.some((item) => item.id === keptCard.id)).toBe(true);
    expect(snapshot.reviews.some((item) => item.cardId === card.id)).toBe(false);
    expect(snapshot.reviews.filter((item) => item.cardId === keptCard.id)).toHaveLength(1);
  });

  it('deletes a card together with its reviews', async () => {
    const deck = await emptyDeck();
    const card = await createCard({ deckId: deck.id, front: 'x', back: 'y', tags: [] }, NOW);
    await gradeCard(card.id, 'again', NOW);

    await deleteCard(card.id);

    const snapshot = await loadSnapshot();
    expect(snapshot.cards.find((item) => item.id === card.id)).toBeUndefined();
    expect(snapshot.reviews.filter((item) => item.cardId === card.id)).toHaveLength(0);
  });
});

describe('export / import round trip', () => {
  it('exports a versioned file that parses and merges without changes', async () => {
    const snapshot = await loadSnapshot();
    const json = serializeExport(snapshot, NOW);
    const bundle = bundleFrom(json);

    expect(bundle.schemaVersion).toBe(1);
    expect(bundle.decks).toHaveLength(snapshot.decks.length);
    expect(bundle.cards).toHaveLength(snapshot.cards.length);

    const plan = planMerge(snapshot, bundle, {});
    expect(plan.decksToAdd).toHaveLength(0);
    expect(plan.cardsToAdd).toHaveLength(0);
    expect(plan.conflicts).toHaveLength(0);
    expect(plan.skipped.cards).toBe(snapshot.cards.length);
  });

  it('adds new entries and skips identical ones', async () => {
    const deck = await emptyDeck('Import-Ziel');
    const card = await createCard({ deckId: deck.id, front: 'neu', back: 'new', tags: [] }, NOW);
    const local = await loadSnapshot();

    const incoming: ImportBundle = {
      schemaVersion: 1,
      exportedAt: NOW_ISO,
      decks: [deck, { id: 'deck-imported', name: 'Aus Datei', locale: 'en', createdAt: NOW_ISO, updatedAt: NOW_ISO }],
      cards: [
        card,
        {
          id: 'card-imported',
          deckId: 'deck-imported',
          front: 'der Switch',
          back: 'the switch',
          tags: ['netzwerk'],
          intervalDays: 0,
          dueAt: NOW_ISO,
          updatedAt: NOW_ISO,
        },
      ],
      reviews: [],
    };

    const plan = planMerge(local, incoming, {});
    expect(plan.decksToAdd.map((item) => item.id)).toEqual(['deck-imported']);
    expect(plan.cardsToAdd.map((item) => item.id)).toEqual(['card-imported']);
    expect(plan.skipped.decks).toBe(1);
    expect(plan.skipped.cards).toBe(1);

    await applyMergePlan(plan);
    const after = await loadSnapshot();
    expect(after.decks.some((item) => item.id === 'deck-imported')).toBe(true);
    expect(after.cards.some((item) => item.id === 'card-imported')).toBe(true);
  });

  it('requires an explicit choice for conflicting ids and blocks the apply until then', async () => {
    const deck = await emptyDeck('Konflikt');
    const local = await loadSnapshot();
    const changed = { ...deck, name: 'Konflikt (aus Datei)' };
    const incoming: ImportBundle = { schemaVersion: 1, exportedAt: NOW_ISO, decks: [changed], cards: [], reviews: [] };

    const unresolved = planMerge(local, incoming, {});
    expect(unresolved.conflicts).toHaveLength(1);
    expect(unresolved.unresolvedConflictIds).toEqual([deck.id]);
    await expect(applyMergePlan(unresolved)).rejects.toThrow(/Unresolved merge conflicts/);

    const keepLocal = planMerge(local, incoming, { [deck.id]: 'keep-local' });
    expect(keepLocal.unresolvedConflictIds).toHaveLength(0);
    await applyMergePlan(keepLocal);
    expect((await loadSnapshot()).decks.find((item) => item.id === deck.id)?.name).toBe('Konflikt');

    const useImported = planMerge(local, incoming, { [deck.id]: 'use-imported' });
    await applyMergePlan(useImported);
    expect((await loadSnapshot()).decks.find((item) => item.id === deck.id)?.name).toBe('Konflikt (aus Datei)');
  });

  it('rolls back the whole import when a reference is broken (no partial write)', async () => {
    const deck = await emptyDeck('Rollback');
    const local = await loadSnapshot();

    const plan = planMerge(
      local,
      {
        schemaVersion: 1,
        exportedAt: NOW_ISO,
        decks: [{ id: 'deck-new', name: 'Neu', locale: 'de', createdAt: NOW_ISO, updatedAt: NOW_ISO }],
        cards: [],
        reviews: [],
      },
      {},
    );
    // Simulate a corrupted plan: a card pointing at a deck that does not exist.
    plan.cardsToAdd.push({
      id: 'card-orphan',
      deckId: 'deck-missing',
      front: 'x',
      back: 'y',
      tags: [],
      intervalDays: 0,
      dueAt: NOW_ISO,
      updatedAt: NOW_ISO,
    });

    await expect(applyMergePlan(plan)).rejects.toThrow(/unknown deck/);

    const after = await loadSnapshot();
    expect(after.decks.some((item) => item.id === 'deck-new')).toBe(false);
    expect(after.decks.some((item) => item.id === deck.id)).toBe(true);
    expect(after.cards.some((item) => item.id === 'card-orphan')).toBe(false);
  });
});
