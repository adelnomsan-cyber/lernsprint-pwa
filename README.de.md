# LernSprint (lernsprint-pwa)

Zweisprachige Lern-App für IT-Fachbegriffe, die nach dem ersten Laden offline funktioniert.
React und TypeScript, Lernstände lokal in IndexedDB, Service Worker über Workbox. Kein Backend,
kein Konto, kein Tracking.

Repository: <https://github.com/adelnomsan-cyber/lernsprint-pwa>
Live-Demo: <https://adelnomsan-cyber.github.io/lernsprint-pwa/>

## README-Überblick

**Zweck:** LernSprint unterstützt das Lernen von IT-Fachvokabular unterwegs, also in Situationen
ohne verlässliche Verbindung. Decks und Karten verwaltet man selbst, der Lernfortschritt bleibt
lokal auf dem Gerät; ein Beispiel-Deck mit 30 Begriffen ist enthalten.

**Was das Projekt zeigt:**

- eine offline-fähige PWA: nach dem ersten erfolgreichen Laden liegt die App-Hülle im
  Service-Worker-Cache, die Lerndaten liegen in IndexedDB, im Cache liegen keine Nutzerdaten;
- einen einfachen, erklärbaren Wiederholungsplan: „Nochmal“ = in 10 Minuten, „Schwer“ = ×1,2,
  „Gut“ = ×2, „Leicht“ = ×3 Tage, Obergrenze 180 Tage, neue Karten mit Tageslimit;
- eine zweisprachige Oberfläche (Deutsch als Standard, Englisch umschaltbar);
- Bedienung per Tastatur (Leertaste deckt auf, 1–4 bewertet, alle Abläufe auch ohne Maus),
  Unterstützung reduzierter Bewegung und klare Fokusführung;
- versionierten Export und Import als JSON (Schema-Version 1) mit Prüfung von Größe, Schema,
  Verweisen und Textlängen sowie einer Konfliktanzeige, bei der jeder Konflikt einzeln entschieden
  werden muss;
- Aussprache des deutschen Begriffs über die Stimme des Geräts (`speechSynthesis`): ein Knopf neben
  dem Wort in der Wiederholung und in der Kartenliste, ohne Audiodateien, ohne Konto und ohne
  Netzanfrage; auf Geräten ohne Sprachausgabe erscheint der Knopf nicht.
- automatisierte Tests: 68 Unit-, Integrations- und Komponententests mit Vitest und
  Testing Library, 23 End-to-End-Tests mit Playwright inklusive Offline- und Tastaturablauf,
  axe-Prüfungen auf den Kernseiten.

**Stack:** React 19.3.1, TypeScript 5.9.3, Vite 7.3.8, eigenes CSS mit Design-Tokens (kein
Tailwind), IndexedDB über `idb` 8.0.4, Service Worker über `vite-plugin-pwa` 2.0.0 (Workbox 7.4.1),
Zod 4.6.7, ein eigenes typisiertes i18n-Modul (keine i18n-Bibliothek), Vitest 5.1.2,
Testing Library 16.3.3, Playwright 1.66.1, axe-core 4.14.1. Genaue Versionen stehen in
`package-lock.json` und im englischen README.

**Barrierefreiheit:** Ziel ist WCAG 2.2 AA. Geprüft wurde automatisiert mit axe (keine
seriösen oder kritischen Befunde auf den Kernseiten), die Farbkontraste der Design-Tokens sind
nachgerechnet (Text mindestens 7,53:1, Formularränder 4,63:1), Tastatur- und Offline-Abläufe sind
durch Playwright-Tests abgedeckt. Eine Zertifizierung wird nicht behauptet; die manuelle Prüfung
ist in `docs/accessibility.md` festgehalten.

## Für Lebenslauf und Anschreiben

LernSprint ist ein Portfolio-Projekt im Frontend-Bereich: eine zweisprachige Lern-App für
IT-Fachbegriffe, die nach dem ersten Laden auch ohne Verbindung nutzbar ist. Umgesetzt ist sie mit
React und TypeScript; die Lernstände liegen lokal in IndexedDB, die Offline-Fähigkeit übernimmt
eine Service-Worker-Schicht, die keine Nutzerdaten im Cache hält. Im Mittelpunkt stehen
Barrierefreiheit und ein einfacher, erklärbarer Wiederholungsplan. Das Projekt zeigt, wie
Zustandsverwaltung, lokale Speicherung und Bedienbarkeit ohne Backend zusammengehalten werden –
belegt durch Unit-, Integrations-, End-to-End- und Barrierefreiheitstests, die im Repository
nachvollziehbar sind.

## Ausbildungsrichtung

LernSprint stützt die Bewerbung auf die Fachrichtung Anwendungsentwicklung des Ausbildungsberufs
Fachinformatiker/in; der Schwerpunkt des Projekts liegt im Frontend, wo Schnittstellengestaltung,
Barrierefreiheit, lokale Datenhaltung und automatisierte Tests zusammenkommen.

## Entstehung und eigener Beitrag

Wichtig für Bewerbung und Gespräch, deshalb hier ausdrücklich:

- Das Projekt entstand aus einer geschriebenen Spezifikation (Portfolio-Blueprint, Projekt 04).
  Die Umsetzung wurde mit KI-Unterstützung erstellt: ein Agent hat den Code nach dieser
  Spezifikation gebaut, die Tests ausgeführt und die Dokumentation erstellt.
- Eigener Beitrag: **[hier den tatsächlichen eigenen Anteil eintragen, zum Beispiel: Durchgehen und
  Erklären aller Abläufe, Anpassung von Texten und Design, eigene Erweiterung X mit Test Y]**.
  Dieser Satz gehört in Bewerbung und Gespräch, solange er zutrifft.
- Vor einer Veröffentlichung als eigenes Werk gilt die Übergabebedingung aus dem Blueprint: das
  Projekt auf einer sauberen Umgebung selbst starten, den zentralen Ablauf erklären, mindestens
  eine eigene, dokumentierte Änderung machen und Fragen zu den Grenzen beantworten können.
- Es werden keine erfundenen Commit-Verläufe und keine ungeprüften Messwerte veröffentlicht. Alle
  Zahlen in diesem Dokument stammen aus Läufen im Repository (`docs/test-report.md`).

## Technischer Stand (geprüft)

| Prüfung | Ergebnis |
| --- | --- |
| `npm run lint` | ohne Befund |
| `npm run typecheck` | ohne Fehler (strict, `noUncheckedIndexedAccess`) |
| `npm run test` | 68 Tests in 10 Dateien, alle grün |
| `npm run e2e` | 23 Tests in 6 Dateien, alle grün (Chromium) |
| axe (Playwright, WCAG 2.2 AA Tags) | keine seriösen oder kritischen Befunde auf Home, Decks, Review (vor und nach dem Aufdecken), Fortschritt, Einstellungen, Import/Export |
| Kontraste der Design-Tokens | Text mindestens 7,53:1, Formularränder 4,63:1, Fokusring 7,28:1 |
| Produktions-Build | `index` 260,3 kB (82,0 kB gzip), `vendor` 50,4 kB (17,8 kB gzip), Zod-Chunk 87,7 kB (25,0 kB gzip), CSS 12,3 kB (3,0 kB gzip) |
| Lighthouse | **nicht gelaufen** in dieser Umgebung, es wird kein Score behauptet |

Details, Grenzen und die Begründung, was bewusst weggelassen wurde, stehen im englischen README
(Abschnitt 9) und in `docs/test-report.md`.
