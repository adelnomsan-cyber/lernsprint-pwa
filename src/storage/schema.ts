import { z } from 'zod';
import type { Card, Deck, Review, Settings } from '../domain/types';
import { RATINGS } from '../domain/types';

/** Import files are capped at 5 MB before they are even read as text. */
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const IMPORT_SCHEMA_VERSION = 1;

export const LIMITS = {
  decks: 200,
  cards: 5000,
  reviews: 50000,
  deckNameLength: 120,
  frontLength: 500,
  backLength: 1000,
  tagsPerCard: 20,
  tagLength: 40,
  intervalDays: 180,
} as const;

const ISO_8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

const isoDate = z
  .string()
  .max(32)
  .refine((value) => ISO_8601.test(value) && !Number.isNaN(Date.parse(value)), {
    message: 'expected an ISO-8601 UTC timestamp',
  });

const uuid = z
  .string()
  .min(8)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/, 'expected an id of letters, digits, "-" or "_"');

export const deckSchema = z.object({
  id: uuid,
  name: z.string().trim().min(1).max(LIMITS.deckNameLength),
  locale: z.enum(['de', 'en']),
  createdAt: isoDate,
  updatedAt: isoDate,
});

export const cardSchema = z.object({
  id: uuid,
  deckId: uuid,
  front: z.string().min(1).max(LIMITS.frontLength),
  back: z.string().min(1).max(LIMITS.backLength),
  tags: z.array(z.string().trim().min(1).max(LIMITS.tagLength)).max(LIMITS.tagsPerCard),
  intervalDays: z.number().int().min(0).max(LIMITS.intervalDays),
  dueAt: isoDate,
  updatedAt: isoDate,
});

export const reviewSchema = z.object({
  id: uuid,
  cardId: uuid,
  reviewedAt: isoDate,
  rating: z.enum(RATINGS),
  previousInterval: z.number().int().min(0).max(LIMITS.intervalDays),
  nextInterval: z.number().int().min(0).max(LIMITS.intervalDays),
});

export const settingsSchema = z.object({
  schemaVersion: z.number().int().min(1).max(IMPORT_SCHEMA_VERSION),
  locale: z.enum(['de', 'en']),
  dailyNewLimit: z.number().int().min(0).max(500),
  reducedMotion: z.boolean(),
});

export const importBundleSchema = z
  .object({
    schemaVersion: z.literal(IMPORT_SCHEMA_VERSION),
    exportedAt: isoDate,
    app: z.string().max(64).optional(),
    decks: z.array(deckSchema).max(LIMITS.decks),
    cards: z.array(cardSchema).max(LIMITS.cards),
    reviews: z.array(reviewSchema).max(LIMITS.reviews),
    settings: settingsSchema.optional(),
  })
  .superRefine((bundle, ctx) => {
    const deckIds = new Set(bundle.decks.map((deck) => deck.id));
    for (const [index, card] of bundle.cards.entries()) {
      if (!deckIds.has(card.deckId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['cards', index, 'deckId'],
          message: 'card references a deck that is not part of this file',
        });
      }
    }
    const duplicateIds = findDuplicateIds([
      ...bundle.decks.map((deck) => deck.id),
      ...bundle.cards.map((card) => card.id),
      ...bundle.reviews.map((review) => review.id),
    ]);
    if (duplicateIds.length > 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['decks'],
        message: `duplicate ids: ${duplicateIds.slice(0, 5).join(', ')}`,
      });
    }
  });

export interface ImportBundle {
  schemaVersion: number;
  exportedAt: string;
  app?: string;
  decks: Deck[];
  cards: Card[];
  reviews: Review[];
  settings?: Settings;
}

export interface SchemaIssue {
  path: string;
  message: string;
}

export type ImportFailure =
  | { code: 'file-too-large'; maxBytes: number; actualBytes: number }
  | { code: 'empty-file' }
  | { code: 'invalid-json' }
  | { code: 'unsupported-version'; found: string }
  | { code: 'invalid-schema'; issues: SchemaIssue[] };

export type ImportParseResult =
  | { ok: true; bundle: ImportBundle }
  | { ok: false; failure: ImportFailure };

function findDuplicateIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates];
}

/**
 * Validates an import file: size, JSON shape, schema version, record limits,
 * id references, timestamps and text lengths. Never throws.
 */
export function parseImport(text: string, byteSize: number): ImportParseResult {
  if (byteSize > MAX_IMPORT_BYTES) {
    return { ok: false, failure: { code: 'file-too-large', maxBytes: MAX_IMPORT_BYTES, actualBytes: byteSize } };
  }
  if (text.trim().length === 0) {
    return { ok: false, failure: { code: 'empty-file' } };
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, failure: { code: 'invalid-json' } };
  }

  if (typeof raw !== 'object' || raw === null) {
    return { ok: false, failure: { code: 'invalid-schema', issues: [{ path: '', message: 'expected a JSON object' }] } };
  }

  const version = (raw as { schemaVersion?: unknown }).schemaVersion;
  if (version !== IMPORT_SCHEMA_VERSION) {
    return { ok: false, failure: { code: 'unsupported-version', found: String(version ?? 'missing') } };
  }

  const parsed = importBundleSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      failure: {
        code: 'invalid-schema',
        issues: parsed.error.issues.slice(0, 10).map((issue) => ({
          path: issue.path.map(String).join('.'),
          message: issue.message,
        })),
      },
    };
  }

  return { ok: true, bundle: parsed.data as ImportBundle };
}
