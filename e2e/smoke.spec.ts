import { expect, test } from '@playwright/test';

test.describe('smoke (LS-01, LS-06, LS-A6)', () => {
  test('loads the German interface with the seeded demo deck', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'LernSprint', level: 1 })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Wiederholen' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  });

  test('toggles the interface language to English and back', async ({ page }) => {
    await page.goto('/#/settings');
    await page.getByLabel('Englisch').click();
    await expect(page.getByRole('link', { name: 'Review' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.getByLabel('German').click();
    await expect(page.getByRole('link', { name: 'Wiederholen' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  });

  test('reviews a card and keeps the progress after a reload', async ({ page }) => {
    await page.goto('/#/review');
    const front = page.getByRole('heading', { level: 2 }).first();
    await expect(front).toBeVisible();

    await page.getByRole('button', { name: 'Antwort anzeigen' }).click();
    await page.getByRole('button', { name: /^Gut/ }).click();
    await expect(page.getByText(/Karte 2 von/)).toBeVisible();

    await page.reload();
    await page.goto('/#/progress');
    await expect(page.getByText('Heute wiederholt').first()).toBeVisible();
    const reviewedToday = page.locator('.stat', { hasText: 'Heute wiederholt' }).locator('.stat__value');
    await expect(reviewedToday).toContainText('1');
  });

  test('serves a web app manifest and a service worker', async ({ page, request }) => {
    await page.goto('/');
    const manifest = await request.get('/manifest.webmanifest');
    expect(manifest.ok()).toBe(true);
    const body = await manifest.json();
    expect(body.name).toBe('LernSprint');
    expect(body.icons.length).toBeGreaterThanOrEqual(3);

    const sw = await request.get('/sw.js');
    expect(sw.ok()).toBe(true);
  });
});
