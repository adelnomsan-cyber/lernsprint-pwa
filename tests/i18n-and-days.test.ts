import { describe, expect, it } from 'vitest';
import { translate } from '../src/i18n';
import { en } from '../src/i18n/en';
import { de } from '../src/i18n/de';
import { currentStreak, reviewsInLastDays, reviewsToday, totalInLastDays } from '../src/domain/stats';
import { lastLocalDays, localDayKey } from '../src/domain/days';
import type { Review } from '../src/domain/types';

const NOW = new Date('2026-12-18T08:00:00.000Z');

function review(id: string, reviewedAt: string): Review {
  return { id, cardId: 'card-1', reviewedAt, rating: 'good', previousInterval: 0, nextInterval: 1 };
}

describe('i18n', () => {
  it('returns German and English copy for the same key', () => {
    expect(translate('de', 'nav.review')).toBe('Wiederholen');
    expect(translate('en', 'nav.review')).toBe('Review');
  });

  it('interpolates placeholders', () => {
    expect(translate('de', 'decks.cardCount', { count: 30 })).toBe('30 Karten');
    expect(translate('en', 'decks.cardCount', { count: 30 })).toBe('30 cards');
  });

  it('keeps unknown placeholders untouched instead of printing undefined', () => {
    expect(translate('en', 'decks.cardCount', {})).toBe('{count} cards');
  });

  it('falls back to the key when a message is missing', () => {
    // @ts-expect-error deliberately invalid key
    expect(translate('de', 'does.not.exist')).toBe('does.not.exist');
  });

  it('has the same set of keys in both languages', () => {
    const flatten = (dictionary: object, prefix = ''): string[] =>
      Object.entries(dictionary).flatMap(([key, value]) =>
        typeof value === 'string' ? [`${prefix}${key}`] : flatten(value as object, `${prefix}${key}.`),
      );
    expect(flatten(en).sort()).toEqual(flatten(de).sort());
  });
});

describe('local day handling', () => {
  it('formats the local day in the requested zone', () => {
    expect(localDayKey(NOW, 'UTC')).toBe('2026-12-18');
    expect(localDayKey(new Date('2026-12-17T23:30:00.000Z'), 'Africa/Cairo')).toBe('2026-12-18');
  });

  it('returns the last n local days oldest first', () => {
    const days = lastLocalDays(NOW, 3, 'UTC');
    expect(days).toEqual(['2026-12-16', '2026-12-17', '2026-12-18']);
  });

  it('counts reviews per day and totals them', () => {
    const reviews = [
      review('a', '2026-12-18T06:00:00.000Z'),
      review('b', '2026-12-18T07:00:00.000Z'),
      review('c', '2026-12-15T07:00:00.000Z'),
      review('d', '2026-12-01T07:00:00.000Z'),
    ];
    const days = reviewsInLastDays(reviews, NOW, 7, 'UTC');
    expect(days).toHaveLength(7);
    expect(days.at(-1)?.count).toBe(2);
    expect(days.at(-4)?.count).toBe(1);
    expect(totalInLastDays(reviews, NOW, 7, 'UTC')).toBe(3);
    expect(reviewsToday(reviews, NOW, 'UTC')).toBe(2);
  });

  it('computes a streak that survives an empty current day', () => {
    const reviews = [
      review('a', '2026-12-17T07:00:00.000Z'),
      review('b', '2026-12-16T07:00:00.000Z'),
      review('c', '2026-12-15T07:00:00.000Z'),
    ];
    expect(currentStreak(reviews, NOW, 'UTC')).toBe(3);
    expect(currentStreak([], NOW, 'UTC')).toBe(0);
  });
});
