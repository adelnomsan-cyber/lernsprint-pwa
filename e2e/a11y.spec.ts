import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SCREENS = [
  { name: 'home', path: '/' },
  { name: 'decks', path: '/#/decks' },
  { name: 'progress', path: '/#/progress' },
  { name: 'settings', path: '/#/settings' },
  { name: 'import-export', path: '/#/data' },
];

for (const screen of SCREENS) {
  test(`axe: no serious or critical issues on ${screen.name} (LS-A5)`, async ({ page }) => {
    await page.goto(screen.path);
    await page.getByRole('heading', { level: 1 }).first().waitFor();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();

    const blocking = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    );
    expect(
      blocking.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(', ')}`),
    ).toEqual([]);
  });
}

test('axe: review screen before and after revealing the answer', async ({ page }) => {
  await page.goto('/#/review');
  await page.getByRole('button', { name: 'Antwort anzeigen' }).waitFor();

  const before = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(
    before.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical'),
  ).toEqual([]);

  await page.getByRole('button', { name: 'Antwort anzeigen' }).click();
  await page.getByText('Wie gut wusstest du es?').waitFor();

  const after = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(
    after.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical'),
  ).toEqual([]);
});
