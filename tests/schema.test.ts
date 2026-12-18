import { describe, expect, it } from 'vitest';
import { LIMITS, MAX_IMPORT_BYTES, parseImport } from '../src/storage/schema';

const NOW = '2026-12-18T08:00:00.000Z';

function validBundle() {
  return {
    schemaVersion: 1,
    exportedAt: NOW,
    app: 'lernsprint-pwa',
    decks: [
      { id: 'deck-0001', name: 'Netzwerk', locale: 'de', createdAt: NOW, updatedAt: NOW },
    ],
    cards: [
      {
        id: 'card-0001',
        deckId: 'deck-0001',
        front: 'der Router',
        back: 'the router',
        tags: ['netzwerk'],
        intervalDays: 0,
        dueAt: NOW,
        updatedAt: NOW,
      },
    ],
    reviews: [
      {
        id: 'review-0001',
        cardId: 'card-0001',
        reviewedAt: NOW,
        rating: 'good',
        previousInterval: 0,
        nextInterval: 1,
      },
    ],
  };
}

const sizeOf = (value: unknown) => Buffer.byteLength(JSON.stringify(value), 'utf8');

describe('parseImport (LS-A3)', () => {
  it('accepts a valid version 1 bundle', () => {
    const bundle = validBundle();
    const result = parseImport(JSON.stringify(bundle), sizeOf(bundle));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.bundle.cards).toHaveLength(1);
      expect(result.bundle.decks[0]?.name).toBe('Netzwerk');
    }
  });

  it('rejects a file larger than 5 MB before parsing', () => {
    const result = parseImport('{}', MAX_IMPORT_BYTES + 1);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.failure.code).toBe('file-too-large');
    }
  });

  it('rejects an empty file', () => {
    const result = parseImport('   ', 3);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.failure.code).toBe('empty-file');
  });

  it('rejects malformed JSON', () => {
    const result = parseImport('{"schemaVersion": 1,', 18);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.failure.code).toBe('invalid-json');
  });

  it('rejects an unsupported schema version', () => {
    const bundle = { ...validBundle(), schemaVersion: 2 };
    const result = parseImport(JSON.stringify(bundle), sizeOf(bundle));
    expect(result.ok).toBe(false);
    if (!result.ok && result.failure.code === 'unsupported-version') {
      expect(result.failure.found).toBe('2');
    } else {
      throw new Error('expected unsupported-version');
    }
  });

  it('rejects a card that references a deck missing from the file', () => {
    const bundle = validBundle();
    bundle.cards[0] = { ...bundle.cards[0]!, deckId: 'deck-unknown' };
    const result = parseImport(JSON.stringify(bundle), sizeOf(bundle));
    expect(result.ok).toBe(false);
    if (!result.ok && result.failure.code === 'invalid-schema') {
      expect(result.failure.issues.some((issue) => issue.path.includes('deckId'))).toBe(true);
    } else {
      throw new Error('expected invalid-schema');
    }
  });

  it('rejects text longer than the allowed length', () => {
    const bundle = validBundle();
    bundle.cards[0] = { ...bundle.cards[0]!, front: 'x'.repeat(LIMITS.frontLength + 1) };
    const result = parseImport(JSON.stringify(bundle), sizeOf(bundle));
    expect(result.ok).toBe(false);
  });

  it('rejects more decks than the record limit allows', () => {
    const bundle = validBundle();
    bundle.decks = Array.from({ length: LIMITS.decks + 1 }, (_, index) => ({
      id: `deck-000${index}`,
      name: `Deck ${index}`,
      locale: 'de' as const,
      createdAt: NOW,
      updatedAt: NOW,
    }));
    bundle.cards = [];
    bundle.reviews = [];
    const result = parseImport(JSON.stringify(bundle), sizeOf(bundle));
    expect(result.ok).toBe(false);
  });

  it('rejects duplicate ids inside the file', () => {
    const bundle = validBundle();
    bundle.decks.push({ ...bundle.decks[0]! });
    const result = parseImport(JSON.stringify(bundle), sizeOf(bundle));
    expect(result.ok).toBe(false);
  });

  it('rejects timestamps that are not ISO-8601 UTC', () => {
    const bundle = validBundle();
    bundle.cards[0] = { ...bundle.cards[0]!, dueAt: '18.12.2026 08:00' };
    const result = parseImport(JSON.stringify(bundle), sizeOf(bundle));
    expect(result.ok).toBe(false);
  });

  it('rejects an interval above the 180 day cap', () => {
    const bundle = validBundle();
    bundle.cards[0] = { ...bundle.cards[0]!, intervalDays: 181 };
    const result = parseImport(JSON.stringify(bundle), sizeOf(bundle));
    expect(result.ok).toBe(false);
  });

  it('rejects an unknown rating', () => {
    const bundle = validBundle();
    bundle.reviews[0] = { ...bundle.reviews[0]!, rating: 'perfect' as unknown as 'good' };
    const result = parseImport(JSON.stringify(bundle), sizeOf(bundle));
    expect(result.ok).toBe(false);
  });

  it('rejects a JSON document that is not an object', () => {
    const result = parseImport('[1,2,3]', 8);
    expect(result.ok).toBe(false);
  });
});
