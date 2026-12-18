import { expect, test } from '@playwright/test';

const NOW = '2026-12-18T08:00:00.000Z';

function bundle(deckName: string) {
  return {
    schemaVersion: 1,
    exportedAt: NOW,
    app: 'lernsprint-pwa',
    decks: [{ id: 'deck-e2e-0001', name: deckName, locale: 'de', createdAt: NOW, updatedAt: NOW }],
    cards: [
      {
        id: 'card-e2e-0001',
        deckId: 'deck-e2e-0001',
        front: 'der Cache',
        back: 'the cache',
        tags: ['web'],
        intervalDays: 0,
        dueAt: NOW,
        updatedAt: NOW,
      },
    ],
    reviews: [],
  };
}

const asFile = (name: string, content: string) => ({
  name,
  mimeType: 'application/json',
  buffer: Buffer.from(content, 'utf8'),
});

test.describe('import validation and merge (LS-03, LS-A3)', () => {
  test('rejects malformed JSON without touching local data', async ({ page }) => {
    await page.goto('/#/data');
    await page.getByLabel('Sicherungsdatei').setInputFiles(asFile('broken.json', '{"schemaVersion": 1,'));

    await expect(page.getByRole('alert')).toContainText('Die Datei ist kein gültiges JSON.');
    await expect(page.getByRole('heading', { name: 'Vorschau' })).toHaveCount(0);

    await page.goto('/#/decks');
    await expect(page.getByText('Import E2E')).toHaveCount(0);
  });

  test('rejects a file larger than 5 MB', async ({ page }) => {
    await page.goto('/#/data');
    const oversized = 'x'.repeat(5 * 1024 * 1024 + 10);
    await page.getByLabel('Sicherungsdatei').setInputFiles(asFile('big.json', oversized));
    await expect(page.getByRole('alert')).toContainText('Die Datei ist größer als 5 MB.');
  });

  test('rejects an unsupported schema version', async ({ page }) => {
    await page.goto('/#/data');
    const payload = JSON.stringify({ ...bundle('Version 2'), schemaVersion: 2 });
    await page.getByLabel('Sicherungsdatei').setInputFiles(asFile('v2.json', payload));
    await expect(page.getByRole('alert')).toContainText('Nicht unterstützte Schema-Version: 2.');
  });

  test('imports a new deck, then requires an explicit choice for a conflict', async ({ page }) => {
    await page.goto('/#/data');
    await page.getByLabel('Sicherungsdatei').setInputFiles(asFile('a.json', JSON.stringify(bundle('Import E2E'))));
    await expect(page.getByRole('heading', { name: 'Vorschau' })).toBeVisible();
    await page.getByRole('button', { name: 'Import anwenden' }).click();
    await expect(page.getByText(/Import abgeschlossen/).first()).toBeVisible();

    await page.goto('/#/decks');
    await expect(page.getByRole('heading', { name: 'Import E2E' })).toBeVisible();

    // Second import changes the same id: a conflict that must be resolved by hand.
    await page.goto('/#/data');
    await page
      .getByLabel('Sicherungsdatei')
      .setInputFiles(asFile('b.json', JSON.stringify(bundle('Import E2E (aus Datei)'))));

    await expect(page.getByRole('heading', { name: /Konflikte/ })).toBeVisible();
    const applyButton = page.getByRole('button', { name: 'Import anwenden' });
    await expect(applyButton).toBeDisabled();
    await expect(page.getByText(/Noch 1 Konflikte offen/)).toBeVisible();

    await page.getByLabel('Lokal behalten').click();
    // Keeping every conflict local means there is nothing left to write.
    await expect(page.getByText('Die Datei enthält keine neuen Einträge.')).toBeVisible();
    await expect(applyButton).toBeDisabled();

    await page.goto('/#/decks');
    await expect(page.getByRole('heading', { name: 'Import E2E' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Import E2E (aus Datei)' })).toHaveCount(0);
  });

  test('resolves a conflict by taking the imported version', async ({ page }) => {
    await page.goto('/#/data');
    await page.getByLabel('Sicherungsdatei').setInputFiles(asFile('a.json', JSON.stringify(bundle('Import E2E'))));
    await page.getByRole('button', { name: 'Import anwenden' }).click();
    await expect(page.getByText(/Import abgeschlossen/).first()).toBeVisible();

    await page.goto('/#/data');
    await page
      .getByLabel('Sicherungsdatei')
      .setInputFiles(asFile('b.json', JSON.stringify(bundle('Import E2E (aus Datei)'))));
    await page.getByLabel('Aus Datei übernehmen').click();
    await page.getByRole('button', { name: 'Import anwenden' }).click();
    await expect(page.getByText(/Import abgeschlossen/).first()).toBeVisible();

    await page.goto('/#/decks');
    await expect(page.getByRole('heading', { name: 'Import E2E (aus Datei)' })).toBeVisible();
  });
});
