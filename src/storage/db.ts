import {
  openDB,
  deleteDB,
  type DBSchema,
  type IDBPDatabase,
  type IDBPTransaction,
  type StoreNames,
} from 'idb';
import type { Card, Deck, Review, Settings } from '../domain/types';
import { DEFAULT_SETTINGS } from '../domain/types';
import { SAMPLE_CARDS, SAMPLE_DECK_NAME } from '../domain/sample-deck';
import { newId } from '../lib/ids';

export const DB_NAME = 'lernsprint';
export const DB_VERSION = 1;
export const SETTINGS_KEY = 'app';

export interface SettingsRecord extends Settings {
  key: string;
}

export interface LernSprintDB extends DBSchema {
  decks: {
    key: string;
    value: Deck;
    indexes: { 'by-updated-at': string };
  };
  cards: {
    key: string;
    value: Card;
    indexes: { 'by-deck': string; 'by-due-at': string };
  };
  reviews: {
    key: string;
    value: Review;
    indexes: { 'by-card': string; 'by-reviewed-at': string };
  };
  settings: {
    key: string;
    value: SettingsRecord;
  };
}

let dbPromise: Promise<IDBPDatabase<LernSprintDB>> | null = null;

/** Opens (and on first run creates + seeds) the database. Cached per module instance. */
export function getDb(): Promise<IDBPDatabase<LernSprintDB>> {
  if (dbPromise === null) {
    dbPromise = openDB<LernSprintDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, _newVersion, transaction) {
        if (oldVersion < 1) {
          const decks = db.createObjectStore('decks', { keyPath: 'id' });
          decks.createIndex('by-updated-at', 'updatedAt');
          const cards = db.createObjectStore('cards', { keyPath: 'id' });
          cards.createIndex('by-deck', 'deckId');
          cards.createIndex('by-due-at', 'dueAt');
          const reviews = db.createObjectStore('reviews', { keyPath: 'id' });
          reviews.createIndex('by-card', 'cardId');
          reviews.createIndex('by-reviewed-at', 'reviewedAt');
          db.createObjectStore('settings', { keyPath: 'key' });

          // Seed the demo deck exactly once, when the database is created.
          seedSampleDeck(transaction);
        }
      },
      blocked() {
        console.warn('LernSprint: another tab holds an older database version open.');
      },
    });
  }
  return dbPromise;
}

function seedSampleDeck(
  transaction: IDBPTransaction<LernSprintDB, StoreNames<LernSprintDB>[], 'versionchange'>,
): void {
  const now = new Date();
  const deck: Deck = {
    id: newId(),
    name: SAMPLE_DECK_NAME,
    locale: 'de',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
  const decks = transaction.objectStore('decks');
  const cards = transaction.objectStore('cards');
  void decks.put(deck);
  for (const sample of SAMPLE_CARDS) {
    const card: Card = {
      id: newId(),
      deckId: deck.id,
      front: sample.front,
      back: sample.back,
      tags: sample.tags,
      intervalDays: 0,
      dueAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    void cards.put(card);
  }
  const settings: SettingsRecord = { key: SETTINGS_KEY, ...DEFAULT_SETTINGS };
  void transaction.objectStore('settings').put(settings);
}

/** Closes the cached connection (tests and the "delete all data" flow use this). */
export async function closeDb(): Promise<void> {
  if (dbPromise === null) return;
  const db = await dbPromise.catch(() => null);
  dbPromise = null;
  db?.close();
}

/** Drops the whole database. Only used by "delete all data" and by tests. */
export async function destroyDb(): Promise<void> {
  await closeDb();
  await deleteDB(DB_NAME);
}
