import { scheduleNext } from '../domain/scheduling';
import type { Card, Deck, Locale, Rating, Review, Settings } from '../domain/types';
import { DEFAULT_SETTINGS, SETTINGS_SCHEMA_VERSION } from '../domain/types';
import { newId } from '../lib/ids';
import { getDb, SETTINGS_KEY, type SettingsRecord } from './db';

export interface Snapshot {
  decks: Deck[];
  cards: Card[];
  reviews: Review[];
  settings: Settings;
}

export interface CardInput {
  deckId: string;
  front: string;
  back: string;
  tags: string[];
}

export async function loadSnapshot(): Promise<Snapshot> {
  const db = await getDb();
  const tx = db.transaction(['decks', 'cards', 'reviews', 'settings'], 'readonly');
  const [decks, cards, reviews, settingsRecord] = await Promise.all([
    tx.objectStore('decks').getAll(),
    tx.objectStore('cards').getAll(),
    tx.objectStore('reviews').getAll(),
    tx.objectStore('settings').get(SETTINGS_KEY),
  ]);
  await tx.done;
  return {
    decks,
    cards,
    reviews,
    settings: normalizeSettings(settingsRecord),
  };
}

export function normalizeSettings(record: SettingsRecord | undefined): Settings {
  if (!record) return { ...DEFAULT_SETTINGS };
  const limit = Number.isFinite(record.dailyNewLimit)
    ? Math.min(500, Math.max(0, Math.floor(record.dailyNewLimit)))
    : DEFAULT_SETTINGS.dailyNewLimit;
  return {
    schemaVersion: record.schemaVersion ?? SETTINGS_SCHEMA_VERSION,
    locale: record.locale === 'en' ? 'en' : 'de',
    dailyNewLimit: limit,
    reducedMotion: record.reducedMotion === true,
  };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const db = await getDb();
  const tx = db.transaction('settings', 'readwrite');
  const store = tx.objectStore('settings');
  const current = normalizeSettings(await store.get(SETTINGS_KEY));
  const next: Settings = { ...current, ...patch, schemaVersion: SETTINGS_SCHEMA_VERSION };
  await store.put({ key: SETTINGS_KEY, ...next });
  await tx.done;
  return next;
}

export async function createDeck(input: { name: string; locale: Locale }, now: Date): Promise<Deck> {
  const db = await getDb();
  const deck: Deck = {
    id: newId(),
    name: input.name.trim(),
    locale: input.locale,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  await db.put('decks', deck);
  return deck;
}

export async function updateDeck(deck: Deck, now: Date): Promise<Deck> {
  const db = await getDb();
  const updated: Deck = { ...deck, name: deck.name.trim(), updatedAt: now.toISOString() };
  await db.put('decks', updated);
  return updated;
}

export async function createCard(input: CardInput, now: Date): Promise<Card> {
  const db = await getDb();
  const deck = await db.get('decks', input.deckId);
  if (!deck) throw new Error(`Unknown deck: ${input.deckId}`);
  const card: Card = {
    id: newId(),
    deckId: input.deckId,
    front: input.front.trim(),
    back: input.back.trim(),
    tags: normalizeTags(input.tags),
    intervalDays: 0,
    dueAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  await db.put('cards', card);
  return card;
}

export async function updateCard(card: Card, now: Date): Promise<Card> {
  const db = await getDb();
  const updated: Card = {
    ...card,
    front: card.front.trim(),
    back: card.back.trim(),
    tags: normalizeTags(card.tags),
    updatedAt: now.toISOString(),
  };
  await db.put('cards', updated);
  return updated;
}

/**
 * Grades a card and records the review in ONE IndexedDB transaction.
 * Either both writes land or neither does (LS-02, page 13).
 */
export async function gradeCard(
  cardId: string,
  rating: Rating,
  now: Date,
): Promise<{ card: Card; review: Review }> {
  const db = await getDb();
  const tx = db.transaction(['cards', 'reviews'], 'readwrite');
  const card = await tx.objectStore('cards').get(cardId);
  if (!card) {
    tx.abort();
    await tx.done.catch(() => undefined);
    throw new Error(`Unknown card: ${cardId}`);
  }

  const next = scheduleNext(card.intervalDays, rating, now);
  const updatedCard: Card = {
    ...card,
    intervalDays: next.intervalDays,
    dueAt: next.dueAt,
    updatedAt: now.toISOString(),
  };
  const review: Review = {
    id: newId(),
    cardId,
    reviewedAt: now.toISOString(),
    rating,
    previousInterval: card.intervalDays,
    nextInterval: next.intervalDays,
  };

  await tx.objectStore('cards').put(updatedCard);
  await tx.objectStore('reviews').add(review);
  await tx.done;
  return { card: updatedCard, review };
}

/** Deletes a single card and every review that belongs to it, in one transaction. */
export async function deleteCard(cardId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['cards', 'reviews'], 'readwrite');
  await tx.objectStore('cards').delete(cardId);
  let cursor = await tx.objectStore('reviews').index('by-card').openCursor(cardId);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

/** Deletes a deck, its cards and their reviews in one transaction (page 13 deletion policy). */
export async function deleteDeck(deckId: string): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['decks', 'cards', 'reviews'], 'readwrite');
  await tx.objectStore('decks').delete(deckId);

  const cardIds: string[] = [];
  let cardCursor = await tx.objectStore('cards').index('by-deck').openCursor(deckId);
  while (cardCursor) {
    cardIds.push(cardCursor.value.id);
    await cardCursor.delete();
    cardCursor = await cardCursor.continue();
  }

  const reviewIndex = tx.objectStore('reviews').index('by-card');
  for (const cardId of cardIds) {
    let reviewCursor = await reviewIndex.openCursor(cardId);
    while (reviewCursor) {
      await reviewCursor.delete();
      reviewCursor = await reviewCursor.continue();
    }
  }
  await tx.done;
}

export async function deleteAllData(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['decks', 'cards', 'reviews'], 'readwrite');
  await Promise.all([
    tx.objectStore('decks').clear(),
    tx.objectStore('cards').clear(),
    tx.objectStore('reviews').clear(),
  ]);
  await tx.done;
}

export function normalizeTags(tags: string[]): string[] {
  const cleaned = tags.map((tag) => tag.trim().toLowerCase()).filter((tag) => tag.length > 0);
  return [...new Set(cleaned)].sort();
}
