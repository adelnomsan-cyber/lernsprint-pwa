# ADR 0001: Pure review engine, transactional writes

- Status: accepted
- Date: 2026-12-18

## Context

The blueprint asks for a deterministic, explainable scheduler and for grading to update the card and
the review "in one IndexedDB transaction", with double submission disabled. The app has no backend,
so the only place where consistency can be enforced is the browser.

## Decision

1. The scheduler is a pure function `scheduleNext(previousIntervalDays, rating, now)` in
   `src/domain/scheduling.ts`. It takes the clock as an argument and returns
   `{ intervalDays, dueAt }`. No module-level `new Date()` inside the domain layer.
2. Every write goes through `src/storage/repo.ts`. `gradeCard` opens one `readwrite` transaction over
   `cards` and `reviews`, performs both writes and awaits `tx.done`. `deleteDeck` deletes the deck,
   its cards and their reviews in one transaction as well.
3. The UI disables the rating buttons while a grade is being written, so a double click cannot
   produce two reviews.

## Consequences

- The acceptance test LS-A1 ("grade a fixed card with an injected clock; all four ratings match the
  specified next due time") is a plain unit test with no browser and no database.
- A failed write leaves the database untouched; there is no half-graded card.
- The UI has to reload the snapshot after a write instead of patching local state, which costs one
  extra read but keeps one source of truth.
- The domain layer cannot be reused for a future sync backend without a mapping layer, which is
  acceptable: the blueprint puts sync behind an explicit account and privacy design.
