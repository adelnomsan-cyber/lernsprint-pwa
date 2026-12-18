import { lastLocalDays, localDayKeyFromIso } from './days';
import type { Card, Review } from './types';

export interface DailyCount {
  dayKey: string;
  count: number;
}

export function reviewsToday(reviews: Review[], now: Date, timeZone?: string): number {
  const today = localDayKeyFromIso(now.toISOString(), timeZone);
  return reviews.filter((review) => localDayKeyFromIso(review.reviewedAt, timeZone) === today).length;
}

export function reviewsInLastDays(reviews: Review[], now: Date, days: number, timeZone?: string): DailyCount[] {
  const keys = lastLocalDays(now, days, timeZone);
  const counts = new Map<string, number>(keys.map((key) => [key, 0]));
  for (const review of reviews) {
    const key = localDayKeyFromIso(review.reviewedAt, timeZone);
    if (key !== null && counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return keys.map((dayKey) => ({ dayKey, count: counts.get(dayKey) ?? 0 }));
}

export function totalInLastDays(reviews: Review[], now: Date, days: number, timeZone?: string): number {
  return reviewsInLastDays(reviews, now, days, timeZone).reduce((sum, day) => sum + day.count, 0);
}

export function dueCount(cards: Card[], reviews: Review[], now: Date): number {
  const reviewed = new Set(reviews.map((review) => review.cardId));
  return cards.filter((card) => reviewed.has(card.id) && Date.parse(card.dueAt) <= now.getTime()).length;
}

/** Consecutive local days (ending today or yesterday) with at least one review. */
export function currentStreak(reviews: Review[], now: Date, timeZone?: string): number {
  const daysWithReviews = new Set(
    reviews
      .map((review) => localDayKeyFromIso(review.reviewedAt, timeZone))
      .filter((key): key is string => key !== null),
  );
  const keys = lastLocalDays(now, 365, timeZone).reverse();
  let streak = 0;
  for (const [index, key] of keys.entries()) {
    if (daysWithReviews.has(key)) {
      streak += 1;
      continue;
    }
    if (index === 0) continue; // today may still be empty without breaking the streak
    break;
  }
  return streak;
}
