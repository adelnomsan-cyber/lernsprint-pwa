# Demo walkthrough (3 minutes)

Run `npm run build && npm run preview` and open <http://127.0.0.1:4173>. The same steps work on the
published GitHub Pages URL.

1. **Language and sample data.** The app opens in German with the demo deck *IT-Grundlagen*
   (30 terms). Go to *Einstellungen*, switch to *Englisch*: navigation and labels change, the cards
   keep their own language. Switch back.
2. **Review.** *Wiederholen* shows the first card. Press *Antwort anzeigen* (or space), then grade
   with *Nochmal / Schwer / Gut / Leicht* (or keys 1-4). Each button shows the next due date before
   you commit: *Nochmal* is ten minutes, *Gut* doubles the interval.
2b. **Pronunciation.** The speaker next to the German term reads it with the device voice; the same
   button sits next to each card in the deck editor. Nothing is downloaded: the browser's own German
   voice does the work, and on a device without one the button is not shown.
3. **Progress.** *Fortschritt* shows due cards, reviews today, the seven-day total and the chart.
4. **Offline.** In DevTools set the network to *Offline* and reload: the app shell comes from the
   service worker, the offline banner appears, reviewing still works. Grade a card, reload again, go
   back online: *Fortschritt* counts the offline review.
5. **Export.** *Import & Export* -> *Sicherung herunterladen* writes `lernsprint-export-*.json`.
6. **Import with a conflict.** Edit the exported file so a deck name differs, import it again: the
   preview lists the conflict and *Import anwenden* stays disabled until you choose *Lokal behalten*
   or *Aus Datei uebernehmen*. Choose the file version and the deck is renamed.
7. **Deletion policy.** *Decks* -> *Deck loeschen* states how many cards and reviews are removed and
   asks for confirmation; the deletion is one transaction.

## What to say in an interview

- Why IndexedDB and not localStorage: structured records, indexes, transactions, no 5 MB string
  limit, no synchronous main-thread writes.
- Why the service worker caches only the app shell: review state must survive cache eviction and
  belongs in a database, not in the HTTP cache.
- How pronunciation works: `speechSynthesis` with a German voice chosen from what the device offers,
  why the button is hidden rather than dead when the device cannot speak, and why this needs no
  audio files, no account and no network.
- How the scheduler works: the four rules, the 180 day cap, the daily new-card limit, and why it is a
  practice algorithm rather than a validated learning method.
- How a failed import leaves no trace: one transaction, references re-checked inside it.
- What is not done: sync, dark mode, Lighthouse measurement, Chromium-only e2e.
