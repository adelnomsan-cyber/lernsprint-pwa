import { describe, expect, it } from 'vitest';
import axe from 'axe-core';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HomePage } from '../src/features/home/HomePage';
import { ReviewPage } from '../src/features/review/ReviewPage';
import { DecksPage } from '../src/features/decks/DecksPage';
import { ProgressPage } from '../src/features/progress/ProgressPage';
import { DataPage } from '../src/features/settings/DataPage';
import { createCard, createDeck, deleteAllData } from '../src/storage/repo';
import { renderWithProviders, TEST_NOW } from './helpers';

/**
 * Automated axe check of the core screens (LS-A5). jsdom has no layout engine,
 * so the color-contrast rule is skipped here and covered by the Playwright run
 * in e2e/a11y.spec.ts against a real browser.
 */
const AXE_OPTIONS: axe.RunOptions = {
  rules: {
    'color-contrast': { enabled: false },
  },
};

async function runAxe(container: HTMLElement) {
  const results = await axe.run(container, AXE_OPTIONS);
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => node.target.join(' ')),
  }));
}

const SERIOUS = new Set(['serious', 'critical']);

describe('automated accessibility checks (axe, LS-A5)', () => {
  it('home screen has no serious or critical violations', async () => {
    const { container } = await renderWithProviders(<HomePage />, { route: '/' });
    const violations = await runAxe(container);
    expect(violations.filter((violation) => SERIOUS.has(violation.impact ?? ''))).toEqual([]);
  });

  it('review screen (front and answer) has no serious or critical violations', async () => {
    await deleteAllData();
    const now = new Date(TEST_NOW);
    const deck = await createDeck({ name: 'Netzwerk', locale: 'de' }, now);
    await createCard({ deckId: deck.id, front: 'der Router', back: 'the router', tags: ['netzwerk'] }, now);

    const user = userEvent.setup();
    const { container } = await renderWithProviders(<ReviewPage />, { route: '/review' });
    expect(await runAxe(container)).toEqual([]);

    await user.click(screen.getByRole('button', { name: /Antwort anzeigen/ }));
    expect(await runAxe(container)).toEqual([]);
  });

  it('deck list has no serious or critical violations', async () => {
    const { container } = await renderWithProviders(<DecksPage />, { route: '/decks' });
    const violations = await runAxe(container);
    expect(violations.filter((violation) => SERIOUS.has(violation.impact ?? ''))).toEqual([]);
  });

  it('progress screen has no serious or critical violations', async () => {
    const { container } = await renderWithProviders(<ProgressPage />, { route: '/progress' });
    const violations = await runAxe(container);
    expect(violations.filter((violation) => SERIOUS.has(violation.impact ?? ''))).toEqual([]);
  });

  it('import/export screen has no serious or critical violations', async () => {
    const { container } = await renderWithProviders(<DataPage />, { route: '/data' });
    const violations = await runAxe(container);
    expect(violations.filter((violation) => SERIOUS.has(violation.impact ?? ''))).toEqual([]);
  });
});
