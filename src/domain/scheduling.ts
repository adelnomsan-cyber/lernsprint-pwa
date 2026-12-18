import type { Rating } from './types';

/** Hard cap on an interval, in days. */
export const MAX_INTERVAL_DAYS = 180;
/** "Again" re-queues the card after this many minutes. */
export const AGAIN_DELAY_MINUTES = 10;
export const MINUTE_MS = 60_000;
export const DAY_MS = 86_400_000;

export interface NextSchedule {
  intervalDays: number;
  dueAt: string;
}

/**
 * The practice scheduler from the specification (page 13). Pure and deterministic:
 * the caller injects `now`, so tests and the UI share one code path.
 *
 *  - Again: interval 0, due now + 10 minutes
 *  - Hard:  max(1, ceil(previous * 1.2)) days
 *  - Good:  max(1, previous * 2) days
 *  - Easy:  max(3, previous * 3) days
 *  - Every result is capped at 180 days.
 */
export function scheduleNext(previousIntervalDays: number, rating: Rating, now: Date): NextSchedule {
  const previous = sanitizeInterval(previousIntervalDays);

  if (rating === 'again') {
    return {
      intervalDays: 0,
      dueAt: new Date(now.getTime() + AGAIN_DELAY_MINUTES * MINUTE_MS).toISOString(),
    };
  }

  const raw = rawInterval(previous, rating);
  const intervalDays = Math.min(MAX_INTERVAL_DAYS, raw);
  return {
    intervalDays,
    dueAt: new Date(now.getTime() + intervalDays * DAY_MS).toISOString(),
  };
}

/** The interval a rating would produce, without touching the clock (used for button previews). */
export function previewInterval(previousIntervalDays: number, rating: Rating): number {
  if (rating === 'again') return 0;
  return Math.min(MAX_INTERVAL_DAYS, rawInterval(sanitizeInterval(previousIntervalDays), rating));
}

function rawInterval(previous: number, rating: Exclude<Rating, 'again'>): number {
  switch (rating) {
    case 'hard':
      return Math.max(1, Math.ceil(previous * 1.2));
    case 'good':
      return Math.max(1, previous * 2);
    case 'easy':
      return Math.max(3, previous * 3);
  }
}

function sanitizeInterval(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(MAX_INTERVAL_DAYS, Math.floor(value));
}
