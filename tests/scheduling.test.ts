import { describe, expect, it } from 'vitest';
import {
  AGAIN_DELAY_MINUTES,
  DAY_MS,
  MAX_INTERVAL_DAYS,
  MINUTE_MS,
  previewInterval,
  scheduleNext,
} from '../src/domain/scheduling';

/**
 * LS-A1: grade a fixed card with an injected clock; all four ratings match the
 * specified next due time.
 */
const NOW = new Date('2026-12-18T08:00:00.000Z');

describe('scheduleNext (LS-A1)', () => {
  it('treats a new card (interval 0) with all four ratings exactly as specified', () => {
    expect(scheduleNext(0, 'again', NOW)).toEqual({
      intervalDays: 0,
      dueAt: new Date(NOW.getTime() + AGAIN_DELAY_MINUTES * MINUTE_MS).toISOString(),
    });
    expect(scheduleNext(0, 'hard', NOW)).toEqual({
      intervalDays: 1,
      dueAt: new Date(NOW.getTime() + DAY_MS).toISOString(),
    });
    expect(scheduleNext(0, 'good', NOW)).toEqual({
      intervalDays: 1,
      dueAt: new Date(NOW.getTime() + DAY_MS).toISOString(),
    });
    expect(scheduleNext(0, 'easy', NOW)).toEqual({
      intervalDays: 3,
      dueAt: new Date(NOW.getTime() + 3 * DAY_MS).toISOString(),
    });
  });

  it('applies the 1.2x / 2x / 3x rules to a card with a 2 day interval', () => {
    expect(scheduleNext(2, 'hard', NOW).intervalDays).toBe(3); // ceil(2.4)
    expect(scheduleNext(2, 'good', NOW).intervalDays).toBe(4);
    expect(scheduleNext(2, 'easy', NOW).intervalDays).toBe(6);
  });

  it('rounds Hard up, never down', () => {
    expect(scheduleNext(1, 'hard', NOW).intervalDays).toBe(2); // ceil(1.2)
    expect(scheduleNext(3, 'hard', NOW).intervalDays).toBe(4); // ceil(3.6)
    expect(scheduleNext(5, 'hard', NOW).intervalDays).toBe(6); // exactly 6
  });

  it('re-queues Again after exactly 10 minutes with interval 0', () => {
    const result = scheduleNext(17, 'again', NOW);
    expect(result.intervalDays).toBe(0);
    expect(result.dueAt).toBe('2026-12-18T08:10:00.000Z');
  });

  it('caps every interval at 180 days', () => {
    expect(scheduleNext(100, 'good', NOW).intervalDays).toBe(MAX_INTERVAL_DAYS);
    expect(scheduleNext(100, 'easy', NOW).intervalDays).toBe(MAX_INTERVAL_DAYS);
    expect(scheduleNext(200, 'hard', NOW).intervalDays).toBe(MAX_INTERVAL_DAYS);
    expect(scheduleNext(60, 'easy', NOW).intervalDays).toBe(MAX_INTERVAL_DAYS);
  });

  it('stores due dates as UTC ISO strings derived from the injected clock', () => {
    const result = scheduleNext(1, 'good', NOW);
    expect(result.dueAt).toBe('2026-12-20T08:00:00.000Z');
    expect(result.dueAt.endsWith('Z')).toBe(true);
  });

  it('sanitises a corrupt interval instead of producing NaN dates', () => {
    expect(scheduleNext(Number.NaN, 'good', NOW).intervalDays).toBe(1);
    expect(scheduleNext(-5, 'good', NOW).intervalDays).toBe(1);
    expect(scheduleNext(2.7, 'good', NOW).intervalDays).toBe(4);
  });

  it('previews the same interval the scheduler writes', () => {
    for (const previous of [0, 1, 2, 7, 30, 60]) {
      for (const rating of ['again', 'hard', 'good', 'easy'] as const) {
        expect(previewInterval(previous, rating)).toBe(scheduleNext(previous, rating, NOW).intervalDays);
      }
    }
  });

  it('is deterministic for the same inputs', () => {
    const first = scheduleNext(9, 'hard', NOW);
    const second = scheduleNext(9, 'hard', new Date(NOW.getTime()));
    expect(first).toEqual(second);
  });
});
