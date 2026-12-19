# LernSprint

[![CI](https://github.com/adelnomsan-cyber/lernsprint-pwa/actions/workflows/ci.yml/badge.svg)](https://github.com/adelnomsan-cyber/lernsprint-pwa/actions/workflows/ci.yml)

Offline-first, bilingual IT vocabulary planner. React + TypeScript PWA, local-first in IndexedDB,
no account, no backend, no tracking.

Live demo: <https://adelnomsan-cyber.github.io/lernsprint-pwa/>

---

## 1. Problem and audience

An IT applicant studies German technical vocabulary and interview topics on the train, where the
connection drops. Most flashcard apps assume a server, an account and a permanent connection, and
they keep the learning history on their side.

LernSprint is built for one person commuting: a static web app that installs to the home screen,
works with no network after the first load, keeps every card and every review on the device, and
lets the user export a versioned JSON backup. German is the default interface language; English is
one toggle away.

## 2. Demo

| Home | Review (answer revealed) |
| --- | --- |
| ![Home screen](screenshots/01-home.png) | ![Review session](screenshots/04-review.png) |

| Deck editor | Progress |
| --- | --- |
| ![Deck editor](screenshots/03-deck-editor.png) | ![Progress screen](screenshots/05-progress.png) |

More screenshots (decks, import/export, settings in German and English, mobile views) are in
[`screenshots/`](screenshots). A short walkthrough script is in [`docs/demo.md`](docs/demo.md).

## 3. Main features and scope

MVP as specified (LS-01 to LS-06):

- **Bilingual interface** (German default, English toggle) with a seeded demo deck of 30 original
  German/English IT terms; create, edit and delete decks and cards; search cards by text and tag.
- **Daily review session**: due cards plus new cards up to a configurable daily limit, reveal the
  answer, grade Again / Hard / Good / Easy, deterministic next due date.
- **Dashboard**: due now, reviewed today, seven-day review count, streak, accessible bar chart.
- **Offline after the first load** with install support where the browser offers it, progress kept
  in IndexedDB across reloads, offline banner and an update prompt that waits for the user.
- **Versioned JSON export/import** (schema version 1) with size, schema, reference and length
  validation, a conflict preview with an explicit choice per conflict, and a single transaction
  that writes either everything or nothing.
- **Pronounce the German term** (LS-07) with the device's own voice: one button next to the word on
  the review card and in the deck list, no audio files, no network request, and the button simply
  does not appear on a device that cannot speak.
- **Responsive, keyboard-operable UI**, reduced-motion support (system setting plus an in-app
  switch), visible focus, labelled controls, no third-party trackers or analytics.

Out of scope for the MVP (see section 9): accounts, sync, sharing decks between devices, dark mode,
recorded audio or a pronunciation check, spaced-repetition research beyond the specified practice
scheduler.

## 4. Architecture and trade-offs

```
React UI (screens, feature hooks)
        │  pure functions, no I/O
        ▼
Domain layer: scheduling.ts · queue.ts · stats.ts · days.ts
        │  explicit repository calls
        ▼
Storage layer: idb wrapper (decks · cards · reviews · settings)
        │
        ▼
IndexedDB  ⇠⇢  Service worker (Workbox precache of the app shell only)
```

- The review engine is a pure function of `(previousIntervalDays, rating, now)`. The clock is
  injected, so the unit tests and the UI run the same code (see `tests/scheduling.test.ts`).
- Grading writes the card update and the review row in one IndexedDB transaction; the import
  applies its whole merge plan in one transaction and re-checks id references inside it.
- The service worker precaches the app shell and never caches user data: review state lives in
  IndexedDB, which is the documented source of truth.
- Routing uses hash URLs so the static build works on GitHub Pages without server rewrites.
- Details, schema and the request flow: [`docs/architecture.md`](docs/architecture.md). Decisions
  and trade-offs: [`docs/adr/`](docs/adr).

## 5. Stack and exact versions

Runtime: Node.js 22.24.0 (`.nvmrc`), npm 10.9.9. All versions are pinned in `package-lock.json`.

| Package | Version | Role |
| --- | --- | --- |
| react / react-dom | 19.3.1 | UI |
| react-router-dom | 7.18.8 | Hash routing, lazy routes |
| typescript | 5.9.3 | Types, strict mode |
| vite | 7.3.8 | Build and dev server |
| vite-plugin-pwa | 2.0.0 | Workbox service worker, manifest |
| workbox-build / workbox-window | 7.4.1 | Precache, update prompt |
| idb | 8.0.4 | Promise wrapper around IndexedDB |
| zod | 4.6.7 | Import schema validation |
| vitest | 5.1.2 | Unit and integration tests |
| @testing-library/react | 16.3.3 | Component tests |
| @playwright/test | 1.66.1 | End-to-end tests |
| axe-core / @axe-core/playwright | 4.14.1 | Automated accessibility checks |
| fake-indexeddb | 6.2.9 | IndexedDB in Node tests |
| eslint / typescript-eslint | 10.17.0 / 8.76.0 | Linting |

Styling is hand-written CSS with design tokens (`src/styles/global.css`); no CSS framework is used.
Internationalisation is a small typed module in `src/i18n` (both dictionaries must have the same
keys, enforced by the `Messages` type) instead of an i18n library.

## 6. Quick start and sample data

```bash
git clone https://github.com/adelnomsan-cyber/lernsprint-pwa.git
cd lernsprint-pwa
npm ci
npm run dev        # http://localhost:5173
```

Production build and local preview (service worker only runs in this mode):

```bash
npm run build
npm run preview    # http://127.0.0.1:4173
```

On first start the app seeds the demo deck **IT-Grundlagen** with 30 German/English terms
(`src/domain/sample-deck.ts`). It is ordinary data: edit or delete it like any other deck. There is
no login and no seed script; the seed is created once when the IndexedDB database is created.

## 7. Test commands and CI

```bash
npm run lint        # eslint, flat config
npm run typecheck   # tsc --noEmit, strict
npm run test        # vitest: 68 unit + integration + component tests
npm run e2e         # playwright: 23 end-to-end tests (builds and previews first)
npm run verify      # lint + typecheck + test + build + e2e
node scripts/check-contrast.mjs   # WCAG contrast of the design tokens
```

CI: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs lint, typecheck, unit tests, build
and the Playwright suite on every push and pull request. Results of the last local run, including
what is *not* covered, are in [`docs/test-report.md`](docs/test-report.md).

## 8. Security and privacy

- No backend, no account, no analytics, no third-party requests. The app loads only its own assets.
- Pronunciation uses the browser's `speechSynthesis` with a German voice the device already has. The
  app sends nothing; whether the platform voice itself is local or cloud-based is the platform's
  decision, and the app works without it.
- Imported card text is rendered as text through React's escaping; there is no `dangerouslySetInnerHTML`,
  no `eval` and no HTML parsing of user or imported content (covered by `tests/xss.test.tsx`).
- Import files are limited to 5 MB and validated with zod: schema version, record counts, id
  references, ISO-8601 UTC timestamps, text and tag lengths, duplicate ids.
- Deletion of a deck removes its cards and reviews in one transaction, after a confirmation dialog.
- Storage is not encrypted; the app never claims otherwise. Anyone with access to the browser
  profile can read the data, so exports should be treated as personal data.
- Threat model, assets and accepted risks: [`docs/threat-model.md`](docs/threat-model.md).
  Reporting a problem: [`SECURITY.md`](SECURITY.md).

## 9. Known limitations and roadmap

- The scheduler is the simple practice algorithm from the specification (Again +10 min,
  Hard ×1.2, Good ×2, Easy ×3, cap 180 days). It is not a validated learning method and does not
  model ease factors or lapses beyond resetting the interval.
- Data lives in one browser profile. Clearing site data deletes it; there is no sync, no backup in
  the cloud, and no multi-device merge beyond the manual JSON import.
- Lighthouse was not run in the build environment used for this repository, so no Lighthouse score
  is claimed. Production build sizes are measured and recorded in `docs/test-report.md`.
- The interface has a light theme only; a dark theme is on the roadmap.
- Pronunciation quality depends on the German voice the device has installed; there is no recorded
  audio and no check of what the learner actually said.
- Workbox precaches the whole app shell, including the (lazily loaded) route chunks, which is a
  deliberate trade-off for reliable offline use.
- GitHub Actions are pinned to major version tags, not to commit SHAs; see
  `docs/threat-model.md` for the reasoning and the follow-up.
- The Playwright suite runs in Chromium only.

Roadmap: sync backend only after an explicit account and privacy design, per the blueprint.

## 10. License, authorship and credits

MIT licensed, see [LICENSE](LICENSE). Copyright (c) 2026 Adel Mohamed Adel Mohamed Eid.

Built as a portfolio project for the German IT training route *Fachinformatiker/in –
Anwendungsentwicklung*, from a written specification. The implementation was produced with AI
assistance (an agent working from the specification, reviewed and run by the author); commit
history and the walkthrough in `docs/demo.md` are there so the author can explain every flow. This
collaboration must be described honestly in applications.

Credits: [Workbox](https://developer.chrome.com/docs/workbox/) for the service worker tooling,
[axe-core](https://github.com/dequelabs/axe-core) for the accessibility checks, and the
[WCAG 2.2](https://www.w3.org/TR/WCAG22/) guidelines as the accessibility target.
German summary for applications: [README.de.md](README.de.md).
