import { describe, expect, it } from 'vitest';
import { buildQueue, countNewIntroducedToday, sessionCards } from '../src/domain/queue';
import type { Card, Review } from '../src/domain/types';

const NOW = new Date('2026-12-18T08:00:00.000Z');

function card(overrides: Partial<Card> & { id: string }): Card {
  return {
    deckId: 'deck-1',
    front: 'front',
    back: 'back',
    tags: [],
    intervalDays: 1,
    dueAt: NOW.toISOString(),
    updatedAt: NOW.toISOString(),
    ...overrides,
  };
}

function review(overrides: Partial<Review> & { id: string; cardId: string }): Review {
  return {
    reviewedAt: '2026-12-17T09:00:00.000Z',
    rating: 'good',
    previousInterval: 0,
    nextInterval: 1,
    ...overrides,
  };
}

describe('buildQueue', () => {
  it('sorts due cards by dueAt and then by card id', () => {
    const cards = [
      card({ id: 'c', dueAt: '2026-12-18T07:00:00.000Z' }),
      card({ id: 'a', dueAt: '2026-12-18T06:00:00.000Z' }),
      card({ id: 'b', dueAt: '2026-12-18T06:00:00.000Z' }),
    ];
    const reviews = cards.map((item) => review({ id: `r-${item.id}`, cardId: item.id }));

    const queue = buildQueue({ cards, reviews, now: NOW, dailyNewLimit: 10 });
    expect(queue.due.map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('caps new cards at the daily limit and leaves due cards uncapped', () => {
    const dueCards = Array.from({ length: 5 }, (_, index) =>
      card({ id: `due-${index}`, dueAt: '2026-12-18T07:00:00.000Z' }),
    );
    const newCards = Array.from({ length: 30 }, (_, index) => card({ id: `new-${String(index).padStart(2, '0')}` }));
    const reviews = dueCards.map((item) => review({ id: `r-${item.id}`, cardId: item.id }));

    const queue = buildQueue({
      cards: [...dueCards, ...newCards],
      reviews,
      now: NOW,
      dailyNewLimit: 4,
    });

    expect(queue.due).toHaveLength(5);
    expect(queue.fresh).toHaveLength(4);
    expect(queue.fresh.map((item) => item.id)).toEqual(['new-00', 'new-01', 'new-02', 'new-03']);
  });

  it('subtracts cards already introduced today from the new-card allowance', () => {
    const introduced = [card({ id: 'new-a' }), card({ id: 'new-b' })];
    const reviews = introduced.map((item) =>
      review({ id: `r-${item.id}`, cardId: item.id, reviewedAt: '2026-12-18T05:00:00.000Z' }),
    );
    const untouched = [card({ id: 'new-c' }), card({ id: 'new-d' })];

    const queue = buildQueue({
      cards: [...introduced, ...untouched],
      reviews,
      now: NOW,
      dailyNewLimit: 3,
    });

    expect(queue.newIntroducedToday).toBe(2);
    expect(queue.newRemaining).toBe(1);
    expect(queue.fresh.map((item) => item.id)).toEqual(['new-c']);
  });

  it('excludes cards scheduled for later and reports them separately', () => {
    const later = card({ id: 'later', dueAt: '2026-12-25T08:00:00.000Z' });
    const queue = buildQueue({
      cards: [later],
      reviews: [review({ id: 'r1', cardId: 'later' })],
      now: NOW,
      dailyNewLimit: 10,
    });

    expect(queue.due).toHaveLength(0);
    expect(queue.later.map((item) => item.id)).toEqual(['later']);
  });

  it('produces an empty queue when the new-card limit is zero', () => {
    const queue = buildQueue({
      cards: [card({ id: 'new-a' })],
      reviews: [],
      now: NOW,
      dailyNewLimit: 0,
    });
    expect(queue.fresh).toHaveLength(0);
    expect(sessionCards(queue)).toHaveLength(0);
  });

  it('orders the session as due cards first, then new cards', () => {
    const due = card({ id: 'due-1', dueAt: '2026-12-18T07:00:00.000Z' });
    const fresh = card({ id: 'new-1' });
    const queue = buildQueue({
      cards: [fresh, due],
      reviews: [review({ id: 'r1', cardId: 'due-1' })],
      now: NOW,
      dailyNewLimit: 10,
    });
    expect(sessionCards(queue).map((item) => item.id)).toEqual(['due-1', 'new-1']);
  });

  it('counts first reviews only, and only for the displayed local day', () => {
    const reviews: Review[] = [
      review({ id: 'r1', cardId: 'a', reviewedAt: '2026-12-18T06:00:00.000Z' }),
      review({ id: 'r2', cardId: 'a', reviewedAt: '2026-12-18T07:30:00.000Z' }),
      review({ id: 'r3', cardId: 'b', reviewedAt: '2026-12-17T23:00:00.000Z' }),
    ];
    expect(countNewIntroducedToday(reviews, NOW)).toBe(1);
  });

  it('uses the configured time zone for the local day boundary', () => {
    // 2026-12-17T23:00Z is already 2026-12-18 in Cairo (UTC+2).
    const reviews = [review({ id: 'r1', cardId: 'a', reviewedAt: '2026-12-17T23:00:00.000Z' })];
    expect(countNewIntroducedToday(reviews, NOW, 'UTC')).toBe(0);
    expect(countNewIntroducedToday(reviews, NOW, 'Africa/Cairo')).toBe(1);
  });
});
