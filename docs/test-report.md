# Test report

Environment: Linux container, Node.js 22.24.0, npm 10.9.9, Chromium 161 (Playwright 1.66.1), unit
test run pinned to `TZ=UTC`. Date: 2026-12-18.

Reproduce with `npm run verify` (lint -> typecheck -> unit tests -> build -> e2e) and
`node scripts/check-contrast.mjs`.

## Summary

| Suite | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | 0 errors, 0 warnings |
| Types | `npm run typecheck` | 0 errors (strict, `noUncheckedIndexedAccess`) |
| Unit / integration / component | `npm run test` | 68 tests in 10 files, all passing |
| End-to-end | `npm run e2e` | 23 tests in 6 files, all passing |
| Contrast | `node scripts/check-contrast.mjs` | 14 token pairs, all above WCAG 2.2 AA |
| axe (real browser) | part of `npm run e2e` | 0 serious/critical findings |

## Unit, integration and component tests

| File | Tests | What it proves |
| --- | --- | --- |
| `tests/scheduling.test.ts` | 9 | LS-A1: all four ratings produce the specified interval and due time from an injected clock; 180 day cap; Hard rounds up; corrupt intervals sanitised; preview equals the written interval |
| `tests/queue.test.ts` | 8 | due cards sorted by `dueAt` then id; new cards capped by the daily limit; due cards never capped; cards introduced today subtracted; later cards excluded; local-day boundary in a time zone |
| `tests/schema.test.ts` | 13 | LS-A3 validation: 5 MB limit, empty file, broken JSON, unsupported version, dangling deck reference, over-long text, record limits, duplicate ids, non-ISO timestamps, interval above the cap, unknown rating |
| `tests/storage.test.ts` | 10 | seed runs once with 30 cards; grading writes card and review in one transaction; unknown card writes nothing; deck deletion cascades cards and reviews; card deletion removes its reviews; export/import round trip; identical ids skipped; conflict needs a decision; broken reference rolls the whole import back |
| `tests/review-flow.test.tsx` | 5 | reveal then grade updates the stored card with the injected clock; double click records one review; empty state; live-region announcement; interval previews on the buttons |
| `tests/xss.test.tsx` | 2 | LS-A4: script-like card text renders as literal text in review and deck editor, nothing executes |
| `tests/a11y.test.tsx` | 5 | axe in jsdom (colour contrast excluded, it needs layout) on home, review before/after reveal, decks, progress, import/export |
| `tests/speech.test.ts` | 5 | LS-07: a German voice is preferred over a remote one, no German voice returns nothing, the utterance carries `lang="de-DE"` and the picked voice, empty text does nothing, a browser without speech synthesis reports no support |
| `tests/speak-button.test.tsx` | 2 | the button is absent on a device that cannot speak; pressing it reads the term once |
| `tests/i18n-and-days.test.ts` | 8 | identical keys in both dictionaries; interpolation; unknown keys; local day in a time zone; last seven days; streak survives an empty current day |

## End-to-end tests (Chromium)

| File | Tests | What it proves |
| --- | --- | --- |
| `e2e/smoke.spec.ts` | 4 | German default, language toggle, review plus reload keeps progress, manifest and service worker are served |
| `e2e/offline.spec.ts` | 2 | LS-A2: offline reload serves the app shell, an offline review is recorded, progress after going back online; offline banner appears and disappears |
| `e2e/import.spec.ts` | 5 | broken JSON, 5 MB limit, unsupported version; import adds a deck; a conflicting id disables apply until a choice is made; both conflict resolutions |
| `e2e/speech.spec.ts` | 2 | LS-07: the review card shows a pronunciation button and pressing it makes no request outside the app's own origin; the deck list offers the same control per card |
| `e2e/keyboard.spec.ts` | 4 | LS-A5: keyboard-only review, space/1-4 shortcuts, keyboard-only import to the apply button, skip link |
| `e2e/a11y.spec.ts` | 6 | axe with WCAG 2.2 AA tags and colour contrast on home, decks, progress, settings, import/export, review before and after revealing the answer |

## Accessibility evidence

- axe-core in a real browser with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`,
  plus the jsdom run in `tests/a11y.test.tsx`. No serious or critical findings.
- Contrast from `scripts/check-contrast.mjs`: lowest text ratio 7.53:1 (`--color-muted` on the page
  background), form control borders 4.63:1, focus ring 7.28:1.
- Manual checks are recorded in `docs/accessibility.md`. No WCAG certification is claimed.

## Performance numbers (measured, not estimated)

`npm run build` on the commit that produced this report:

| Asset | Size | gzip |
| --- | --- | --- |
| `assets/index-*.js` (app + React runtime) | 260.3 kB | 82.0 kB |
| `assets/vendor-*.js` (React, React DOM, router) | 50.4 kB | 17.8 kB |
| `assets/validation-*.js` (zod) | 87.7 kB | 25.0 kB |
| `assets/index-*.css` | 12.3 kB | 3.0 kB |
| largest lazy route chunk (`DataPage`) | 7.1 kB | 2.4 kB |
| service worker precache | 24 entries, 461 KiB | - |

## What was not tested

- **Lighthouse was not run.** No Lighthouse run was possible in this environment, so no score is
  reported or claimed anywhere; the build sizes above are the measured substitute.
- **Firefox and WebKit** are not covered; the Playwright project runs Chromium only.
- **Real device install** (iOS/Android home screen) was not exercised; the manifest and the
  registration are covered by the smoke test only.
- **Storage eviction** is documented as a risk but cannot be triggered deterministically.
- **Screen reader testing** with NVDA/JAWS/VoiceOver was not performed; the manual review covered
  keyboard operation, focus order, zoom and the accessibility tree in Chromium.
