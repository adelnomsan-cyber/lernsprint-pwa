import { localDayKeyFromIso } from './days';
import type { Card, Review } from './types';

export interface QueueInput {
  cards: Card[];
  reviews: Review[];
  now: Date;
  dailyNewLimit: number;
  timeZone?: string;
}

export interface ReviewQueue {
  /** Reviewed cards whose dueAt has passed, sorted by dueAt then card id. */
  due: Card[];
  /** Cards without any review, capped by the remaining daily new allowance, sorted by id. */
  fresh: Card[];
  /** Reviewed cards that are scheduled for later. */
  later: Card[];
  /** How many new cards were already introduced today (local day). */
  newIntroducedToday: number;
  /** Remaining new-card allowance for today. */
  newRemaining: number;
}

const byDueThenId = (a: Card, b: Card): number => {
  const dueDiff = Date.parse(a.dueAt) - Date.parse(b.dueAt);
  return dueDiff !== 0 ? dueDiff : a.id.localeCompare(b.id);
};

const byId = (a: Card, b: Card): number => a.id.localeCompare(b.id);

/** Card ids that already have at least one review. */
export function reviewedCardIds(reviews: Review[]): Set<string> {
  return new Set(reviews.map((review) => review.cardId));
}

/**
 * Counts cards whose *first* review happened on the local calendar day of `now`.
 * That is the number that has to be subtracted from `dailyNewLimit`.
 */
export function countNewIntroducedToday(reviews: Review[], now: Date, timeZone?: string): number {
  const today = localDayKeyFromIso(now.toISOString(), timeZone);
  const firstReviewByCard = new Map<string, string>();

  for (const review of reviews) {
    const key = localDayKeyFromIso(review.reviewedAt, timeZone);
    if (key === null) continue;
    const current = firstReviewByCard.get(review.cardId);
    if (current === undefined || Date.parse(review.reviewedAt) < Date.parse(current)) {
      firstReviewByCard.set(review.cardId, review.reviewedAt);
    }
  }

  let count = 0;
  for (const firstReviewAt of firstReviewByCard.values()) {
    if (localDayKeyFromIso(firstReviewAt, timeZone) === today) count += 1;
  }
  return count;
}

/**
 * Builds the daily review queue: due reviewed cards (never capped) plus new cards
 * up to the configured daily limit. Deterministic for a given clock and data set.
 */
export function buildQueue({ cards, reviews, now, dailyNewLimit, timeZone }: QueueInput): ReviewQueue {
  const reviewed = reviewedCardIds(reviews);
  const nowMs = now.getTime();
  const due: Card[] = [];
  const later: Card[] = [];
  const unseen: Card[] = [];

  for (const card of cards) {
    if (reviewed.has(card.id)) {
      if (Date.parse(card.dueAt) <= nowMs) due.push(card);
      else later.push(card);
    } else {
      unseen.push(card);
    }
  }

  const newIntroducedToday = countNewIntroducedToday(reviews, now, timeZone);
  const limit = Number.isFinite(dailyNewLimit) ? Math.max(0, Math.floor(dailyNewLimit)) : 0;
  const newRemaining = Math.max(0, limit - newIntroducedToday);

  return {
    due: due.sort(byDueThenId),
    fresh: unseen.sort(byId).slice(0, newRemaining),
    later: later.sort(byDueThenId),
    newIntroducedToday,
    newRemaining,
  };
}

/** The ordered list the review session walks through: due cards first, then new cards. */
export function sessionCards(queue: ReviewQueue): Card[] {
  return [...queue.due, ...queue.fresh];
}
