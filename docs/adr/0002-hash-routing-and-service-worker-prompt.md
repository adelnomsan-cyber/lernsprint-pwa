# ADR 0002: Hash routing and a user-controlled service worker update

- Status: accepted
- Date: 2026-12-18

## Context

The app is deployed as a static site (GitHub Pages). It must keep working offline after the first
load, deep links must survive a reload, and an update must never throw away a review in progress.
GitHub Pages serves static files only: no rewrites, no fallback to `index.html` for unknown paths.

## Decision

1. **Hash routing** (`/#/review`) with `react-router-dom`. Deep links work on any static host without
   configuration.
2. **Precache the app shell only.** `vite-plugin-pwa` (Workbox `generateSW`) precaches HTML, JS, CSS
   and icons. No runtime caching rule is defined, so user data is never written to Cache Storage;
   the review state stays in IndexedDB.
3. **Update prompt instead of silent reload.** `registerType: 'prompt'` with `skipWaiting: false`;
   the registration in `src/main.tsx` publishes a "new version available" state, and the user
   presses "Update now" (or dismisses it) in `UpdatePrompt`.

## Consequences

- URLs contain `#`. Sharing a link to a deck or the review screen works, but the fragment is not
  sent to the server, which is fine because there is no server.
- A new build is not active until the user accepts it. Users can stay on an older build, which is
  the intended behaviour for an offline learning tool.
- Because the whole shell is precached, the first install downloads the route chunks too (~460 KiB
  precache). The alternative (runtime caching of chunks) would make the app unreliable offline after
  the first visit, which contradicts LS-04.
- If the app is later moved to a host with rewrites, switching to the History API is a contained
  change: router import plus one `404.html` fallback.
