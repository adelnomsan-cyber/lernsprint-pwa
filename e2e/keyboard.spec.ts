import { expect, test, type Page } from '@playwright/test';

/** Walks the real tab order until the target is focused (max 40 stops). */
async function tabUntilFocused(page: Page, target: ReturnType<Page['locator']>): Promise<void> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  throw new Error('target never received focus through Tab');
}

/**
 * LS-A5: review and import work with the keyboard only.
 */
test('keyboard-only review session', async ({ page }) => {
  await page.goto('/#/review');
  await page.getByRole('heading', { name: 'Wiederholung', level: 1 }).waitFor();

  const showAnswer = page.getByRole('button', { name: 'Antwort anzeigen' });
  await tabUntilFocused(page, showAnswer);
  await page.keyboard.press('Enter');

  const good = page.getByRole('button', { name: /^Gut/ });
  await expect(good).toBeVisible();
  await tabUntilFocused(page, good);
  await page.keyboard.press('Enter');

  await expect(page.getByText(/Karte 2 von/)).toBeVisible();
});

test('the review card accepts the space and 1-4 shortcuts', async ({ page }) => {
  await page.goto('/#/review');
  const card = page.locator('article.review-card');
  await card.waitFor();
  await card.focus();
  await page.keyboard.press('Space');
  await expect(page.getByText('Wie gut wusstest du es?')).toBeVisible();
  await page.keyboard.press('3');
  await expect(page.getByText(/Karte 2 von/)).toBeVisible();
});

test('keyboard-only import flow reaches the apply button', async ({ page }) => {
  await page.goto('/#/data');
  const fileInput = page.getByLabel('Sicherungsdatei');
  await tabUntilFocused(page, fileInput);

  await fileInput.setInputFiles({
    name: 'bundle.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: '2026-12-18T08:00:00.000Z',
        app: 'lernsprint-pwa',
        decks: [
          {
            id: 'deck-kbd-0001',
            name: 'Tastatur-Test',
            locale: 'de',
            createdAt: '2026-12-18T08:00:00.000Z',
            updatedAt: '2026-12-18T08:00:00.000Z',
          },
        ],
        cards: [],
        reviews: [],
      }),
      'utf8',
    ),
  });

  const apply = page.getByRole('button', { name: 'Import anwenden' });
  await tabUntilFocused(page, apply);
  await page.keyboard.press('Enter');
  await expect(page.getByText(/Import abgeschlossen/).first()).toBeVisible();
});

test('skip link moves focus to the main region', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('heading', { name: 'LernSprint', level: 1 }).waitFor();
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Zum Inhalt springen' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});
