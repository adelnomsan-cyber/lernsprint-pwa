import { expect, test } from '@playwright/test';

test.describe('pronunciation (LS-07)', () => {
  test('the review card reads the German term with the device voice, without a network request', async ({ page }) => {
    await page.goto('/#/review');
    const speak = page.getByRole('button', { name: /^Aussprache abspielen:/ }).first();
    await expect(speak).toBeVisible();

    const external: string[] = [];
    page.on('request', (request) => {
      const url = request.url();
      if (!url.startsWith('http://127.0.0.1:4173') && !url.startsWith('data:')) external.push(url);
    });

    await speak.click();
    await page.waitForTimeout(200);

    expect(external).toEqual([]);
  });

  test('the same control reads a card from the deck list', async ({ page }) => {
    await page.goto('/#/decks');
    await page.getByRole('link', { name: 'Deck bearbeiten' }).first().click();
    await expect(page.getByRole('button', { name: /^Aussprache abspielen:/ }).first()).toBeVisible();
  });
});
