// Captures the screenshots used in the README and docs. Run against `npm run preview`.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
mkdirSync('screenshots', { recursive: true });

const browser = await chromium.launch();

async function newPage(viewport) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: 'de-DE' });
  const page = await context.newPage();
  await page.goto(`${BASE}/`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  return { context, page };
}

const desktop = await newPage({ width: 1280, height: 900 });

// Build up a little history so the progress screen is not empty.
await desktop.page.goto(`${BASE}/#/review`);
for (let i = 0; i < 6; i += 1) {
  const show = desktop.page.getByRole('button', { name: 'Antwort anzeigen' });
  if (!(await show.count())) break;
  await show.click();
  await desktop.page.getByRole('button', { name: /^Gut/ }).click();
  await desktop.page.waitForTimeout(120);
}

await desktop.page.goto(`${BASE}/`);
await desktop.page.getByRole('heading', { level: 1 }).waitFor();
await desktop.page.screenshot({ path: 'screenshots/01-home.png', fullPage: true });

await desktop.page.goto(`${BASE}/#/decks`);
await desktop.page.getByRole('heading', { name: 'Decks', level: 1 }).waitFor();
await desktop.page.screenshot({ path: 'screenshots/02-decks.png', fullPage: true });

await desktop.page.getByRole('link', { name: 'Deck bearbeiten' }).first().click();
await desktop.page.getByRole('heading', { name: 'Karten in diesem Deck', level: 2 }).waitFor();
await desktop.page.screenshot({ path: 'screenshots/03-deck-editor.png', fullPage: true });

await desktop.page.goto(`${BASE}/#/review`);
await desktop.page.getByRole('button', { name: 'Antwort anzeigen' }).click();
await desktop.page.getByText('Wie gut wusstest du es?').waitFor();
await desktop.page.screenshot({ path: 'screenshots/04-review.png', fullPage: true });

await desktop.page.goto(`${BASE}/#/progress`);
await desktop.page.getByRole('heading', { name: 'Fortschritt', level: 1 }).waitFor();
await desktop.page.screenshot({ path: 'screenshots/05-progress.png', fullPage: true });

await desktop.page.goto(`${BASE}/#/data`);
await desktop.page.getByRole('heading', { name: 'Import & Export', level: 1 }).waitFor();
await desktop.page.screenshot({ path: 'screenshots/06-import-export.png', fullPage: true });

await desktop.page.goto(`${BASE}/#/settings`);
await desktop.page.getByRole('heading', { name: 'Einstellungen', level: 1 }).waitFor();
await desktop.page.screenshot({ path: 'screenshots/07-settings.png', fullPage: true });

// English interface, for the bilingual claim.
await desktop.page.getByLabel('Englisch').click();
await desktop.page.getByRole('heading', { name: 'Settings', level: 1 }).waitFor();
await desktop.page.screenshot({ path: 'screenshots/08-settings-en.png', fullPage: true });

const mobile = await newPage({ width: 390, height: 844 });
await mobile.page.screenshot({ path: 'screenshots/09-mobile-home.png', fullPage: true });
await mobile.page.goto(`${BASE}/#/review`);
await mobile.page.getByRole('button', { name: 'Antwort anzeigen' }).click();
await mobile.page.getByText('Wie gut wusstest du es?').waitFor();
await mobile.page.screenshot({ path: 'screenshots/10-mobile-review.png', fullPage: true });

await browser.close();
console.log('screenshots written');
