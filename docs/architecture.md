# Architecture

## Overview

LernSprint is a static single-page application. There is no backend and no runtime configuration:
the browser is the whole system.

```
┌────────────────────────────────────────────────────────────────────┐
│ Browser                                                            │
│                                                                    │
│  React UI  ── screens: home, decks, deck editor, review,           │
│             │           progress, settings, import/export          │
│             │  feature hooks (useAppState)                         │
│             ▼                                                      │
│  Domain (pure, no I/O)                                             │
│    scheduling.ts   scheduleNext(previous, rating, now)             │
│    queue.ts        buildQueue(cards, reviews, now, limit)          │
│    stats.ts        reviewsToday, last 7 days, streak               │
│    days.ts         local calendar day in the displayed time zone   │
│             │                                                      │
│             ▼                                                      │
│  Storage (src/storage)                                             │
│    repo.ts      repositories, one transaction per write            │
│    transfer.ts  export, merge plan, transactional apply            │
│    schema.ts    zod validation of import files                     │
│             │                                                      │
│             ▼                                                      │
│  IndexedDB "lernsprint" v1                                         │
│    decks · cards · reviews · settings                              │
│                                                                    │
│  Service worker (Workbox, generateSW)                              │
│    precache: app shell (html, js, css, icons)                      │
│    never caches: user data, API responses (there are none)         │
└────────────────────────────────────────────────────────────────────┘
```

## Request flow of a review

1. `ReviewPage` asks `buildQueue` for the ordered session: due reviewed cards (sorted by `dueAt`,
   then id) followed by new cards up to the daily limit.
2. The session is a snapshot of card ids. Grading does not rebuild it, so the queue cannot shift
   under the user.
3. A rating calls `gradeCard(cardId, rating, now)` in `src/storage/repo.ts`. That function opens one
   `readwrite` transaction over `cards` and `reviews`, computes `scheduleNext(...)`, writes the
   updated card and adds the review row, then commits.
4. `AppState` reloads the snapshot; the dashboard, queue counters and progress chart re-derive from
   it. There is no second source of truth.

## Data model

| Object store | Key | Fields | Indexes |
| --- | --- | --- | --- |
| `decks` | `id` | `id`, `name`, `locale`, `createdAt`, `updatedAt` | `by-updated-at` |
| `cards` | `id` | `id`, `deckId`, `front`, `back`, `tags`, `intervalDays`, `dueAt`, `updatedAt` | `by-deck`, `by-due-at` |
| `reviews` | `id` | `id`, `cardId`, `reviewedAt`, `rating`, `previousInterval`, `nextInterval` | `by-card`, `by-reviewed-at` |
| `settings` | `key` | `key` ("app"), `schemaVersion`, `locale`, `dailyNewLimit`, `reducedMotion` | – |

All timestamps are ISO-8601 UTC strings. Day-based counters (`reviewed today`, seven-day chart)
convert to the local calendar day at read time through `Intl.DateTimeFormat`, so a review at 23:30
local time counts for that local day even though it is stored in UTC.

The database is created (and the demo deck seeded) exactly once, in the `upgrade` callback. There is
no destructive migration in v1; a future schema change adds a new version branch in the same
callback and keeps existing records.

## Import pipeline

```
File → size check (≤ 5 MB) → JSON.parse → schema version check → zod schema
     → planMerge(local, incoming, resolutions)
     → preview (adds, replaces, skips, conflicts)
     → applyMergePlan(plan) in ONE transaction, references re-checked inside
```

Merge rules: unknown ids are added; ids with identical content are skipped; ids with different
content become conflicts that the user resolves one by one (`keep local` or `use from file`). A plan
with an unresolved conflict cannot be applied. If anything inside the transaction fails, the
transaction aborts and nothing is written (covered by `tests/storage.test.ts`).

## Offline behaviour

`src/lib/speech.ts` is a thin wrapper over the browser's `speechSynthesis`: it picks a German voice
from the ones the device offers, sets the utterance language and rate, and does nothing at all when
the browser cannot speak, so the button is simply not rendered. There is no audio file in the bundle
and no request, which is why pronunciation also works offline.

`vite-plugin-pwa` generates a Workbox service worker that precaches the built app shell and serves
`index.html` as the navigation fallback. `registerType: 'prompt'` plus `skipWaiting: false` means a
new build waits until the user presses "Update now" in the update banner, so a running review is
never reloaded from under the user. User data never enters the Cache Storage API.

## Routing and code splitting

Hash routing (`/#/review`) keeps deep links working on GitHub Pages without server rewrites. Home and
Review are in the initial bundle; decks, deck editor, progress, settings and import/export are
lazy-loaded route chunks.

## Deliberate trade-offs

- **Pure domain + explicit storage calls** instead of a state library: fewer moving parts, and the
  review engine can be tested without a DOM or a database.
- **Hash routing** instead of the History API: no server configuration, at the cost of `#` in URLs.
- **Own i18n module** instead of i18next: two typed dictionaries, no runtime dependency, and the
  compiler enforces key parity.
- **Snapshot sessions**: a graded card leaves the session even when the rating is "Again" (it is due
  again in ten minutes). This keeps the session finite and matches the scheduler.
