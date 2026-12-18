import { expect, test } from '@playwright/test';

/**
 * LS-A2: after the first load, go offline, review, refresh, come back online,
 * and the progress is still there.
 */
test('works offline after the first load and keeps progress (LS-A2)', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, undefined, {
    timeout: 20_000,
  });

  await page.goto('/#/review');
  await expect(page.getByRole('button', { name: 'Antwort anzeigen' })).toBeVisible();
  await page.getByRole('button', { name: 'Antwort anzeigen' }).click();
  await page.getByRole('button', { name: /^Gut/ }).click();
  await expect(page.getByText(/Karte 2 von/)).toBeVisible();

  await context.setOffline(true);
  await page.reload();

  // The app shell comes from the service worker cache, not the network: the
  // review route renders and the offline state is announced.
  await expect(page.getByRole('heading', { name: 'Wiederholung', level: 1 })).toBeVisible();
  await expect(page.getByTestId('offline-banner')).toBeVisible();

  await page.goto('/#/review');
  await expect(page.getByRole('button', { name: 'Antwort anzeigen' })).toBeVisible();
  await page.getByRole('button', { name: 'Antwort anzeigen' }).click();
  await page.getByRole('button', { name: /^Gut/ }).click();
  await expect(page.getByText(/Karte 2 von/)).toBeVisible();

  await page.reload();
  await context.setOffline(false);
  await page.goto('/#/progress');

  const reviewedToday = page.locator('.stat', { hasText: 'Heute wiederholt' }).locator('.stat__value');
  await expect(reviewedToday).toContainText('2');
  await expect(page.getByTestId('offline-banner')).toHaveCount(0);
});

test('shows the offline banner when the connection drops while online', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(() => navigator.serviceWorker?.controller !== null, undefined, {
    timeout: 20_000,
  });
  await expect(page.getByTestId('offline-banner')).toHaveCount(0);
  await context.setOffline(true);
  await expect(page.getByTestId('offline-banner')).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByTestId('offline-banner')).toHaveCount(0);
});
