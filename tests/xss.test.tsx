import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { ReviewPage } from '../src/features/review/ReviewPage';
import { DeckEditorPage } from '../src/features/decks/DeckEditorPage';
import { createCard, createDeck, deleteAllData } from '../src/storage/repo';
import { renderWithProviders, TEST_NOW } from './helpers';

const SCRIPT_FRONT = '<script>window.__lernsprintXss = 1</script>';
const IMG_BACK = '<img src=x onerror="window.__lernsprintXss = 2">';

declare global {
  interface Window {
    __lernsprintXss?: number;
  }
}

async function deckWithHostileText() {
  await deleteAllData();
  const now = new Date(TEST_NOW);
  const deck = await createDeck({ name: 'Sicherheit', locale: 'de' }, now);
  const card = await createCard({ deckId: deck.id, front: SCRIPT_FRONT, back: IMG_BACK, tags: ['xss'] }, now);
  return { deck, card };
}

/** LS-A4: imported card text must render as text; no script may execute. */
describe('card text rendering (LS-A4)', () => {
  it('renders script-like card text as literal text in the review session', async () => {
    await deckWithHostileText();
    const user = userEvent.setup();
    await renderWithProviders(<ReviewPage />, { route: '/review' });

    const heading = screen.getByRole('heading', { name: SCRIPT_FRONT });
    expect(heading.textContent).toBe(SCRIPT_FRONT);

    await user.click(screen.getByRole('button', { name: /Antwort anzeigen/ }));
    expect(screen.getByText(IMG_BACK)).toBeInTheDocument();

    expect(window.__lernsprintXss).toBeUndefined();
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });

  it('renders script-like card text as literal text in the deck editor', async () => {
    const { deck } = await deckWithHostileText();
    await renderWithProviders(
      <Routes>
        <Route path="/decks/:deckId" element={<DeckEditorPage />} />
      </Routes>,
      { route: `/decks/${deck.id}` },
    );

    expect(screen.getAllByText(SCRIPT_FRONT).length).toBeGreaterThan(0);
    expect(window.__lernsprintXss).toBeUndefined();
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('img[src="x"]')).toBeNull();
  });
});
