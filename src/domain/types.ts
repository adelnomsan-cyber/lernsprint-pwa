/**
 * Core data model. Field names follow the specification table in the blueprint
 * (pages 13-14): decks, cards, reviews, settings. Timestamps are ISO-8601 UTC strings.
 */

export type Locale = 'de' | 'en';

export const RATINGS = ['again', 'hard', 'good', 'easy'] as const;
export type Rating = (typeof RATINGS)[number];

export interface Deck {
  id: string;
  name: string;
  locale: Locale;
  createdAt: string;
  updatedAt: string;
}

export interface Card {
  id: string;
  deckId: string;
  front: string;
  back: string;
  tags: string[];
  /** Current interval in whole days. 0 means "new / relearning". */
  intervalDays: number;
  /** Next due time, ISO-8601 UTC. */
  dueAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  cardId: string;
  reviewedAt: string;
  rating: Rating;
  previousInterval: number;
  nextInterval: number;
}

export interface Settings {
  /** Record-level schema version, independent of the IndexedDB version. */
  schemaVersion: number;
  locale: Locale;
  dailyNewLimit: number;
  reducedMotion: boolean;
}

export const SETTINGS_SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: Settings = {
  schemaVersion: SETTINGS_SCHEMA_VERSION,
  locale: 'de',
  dailyNewLimit: 20,
  reducedMotion: false,
};

export interface DeckWithCounts {
  deck: Deck;
  cardCount: number;
  dueCount: number;
  newCount: number;
}
