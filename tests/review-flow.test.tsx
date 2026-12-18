import { describe, expect, it } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReviewPage } from '../src/features/review/ReviewPage';
import { createCard, createDeck, deleteAllData, loadSnapshot } from '../src/storage/repo';
import { renderWithProviders, TEST_NOW } from './helpers';

async function singleCardDeck() {
  await deleteAllData();
  const now = new Date(TEST_NOW);
  const deck = await createDeck({ name: 'Netzwerk', locale: 'de' }, now);
  const card = await createCard(
    { deckId: deck.id, front: 'der Router', back: 'the router', tags: ['netzwerk'] },
    now,
  );
  return { deck, card };
}

describe('review session (component, LS-01/LS-02/LS-A1)', () => {
  it('reveals the answer and grades with the injected clock', async () => {
    const { card } = await singleCardDeck();
    const user = userEvent.setup();
    await renderWithProviders(<ReviewPage />, { route: '/review' });

    expect(screen.getByRole('heading', { name: 'der Router' })).toBeInTheDocument();
    expect(screen.queryByText('the router')).toBeNull();

    await user.click(screen.getByRole('button', { name: /Antwort anzeigen/ }));
    expect(screen.getByText('the router')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Gut/ }));

    await waitFor(async () => {
      const snapshot = await loadSnapshot();
      const stored = snapshot.cards.find((item) => item.id === card.id);
      expect(stored?.intervalDays).toBe(1);
      expect(stored?.dueAt).toBe('2026-12-19T08:00:00.000Z');
      expect(snapshot.reviews.filter((review) => review.cardId === card.id)).toHaveLength(1);
    });
  });

  it('records only one review when the grade button is used twice', async () => {
    const { card } = await singleCardDeck();
    const user = userEvent.setup();
    await renderWithProviders(<ReviewPage />, { route: '/review' });

    await user.click(screen.getByRole('button', { name: /Antwort anzeigen/ }));
    const good = screen.getByRole('button', { name: /Gut/ });
    await user.click(good);
    await user.click(good);

    await waitFor(async () => {
      const snapshot = await loadSnapshot();
      expect(snapshot.reviews.filter((review) => review.cardId === card.id)).toHaveLength(1);
    });
  });

  it('shows the empty state when nothing is due and the new limit is used up', async () => {
    await deleteAllData();
    await renderWithProviders(<ReviewPage />, { route: '/review' });
    expect(screen.getByRole('heading', { name: 'Gerade ist nichts zu wiederholen.' })).toBeInTheDocument();
  });

  it('announces the grading result in the live region', async () => {
    await singleCardDeck();
    const user = userEvent.setup();
    await renderWithProviders(<ReviewPage />, { route: '/review' });

    await user.click(screen.getByRole('button', { name: /Antwort anzeigen/ }));
    await user.click(screen.getByRole('button', { name: /Leicht/ }));

    await waitFor(() => {
      expect(screen.getByTestId('live-region').textContent).toContain('Bewertet: Leicht');
    });
  });

  it('shows the next due time on the rating buttons', async () => {
    await singleCardDeck();
    const user = userEvent.setup();
    await renderWithProviders(<ReviewPage />, { route: '/review' });
    await user.click(screen.getByRole('button', { name: /Antwort anzeigen/ }));

    expect(screen.getByRole('button', { name: /Nochmal/ }).textContent).toContain('in 10 Minuten');
    expect(screen.getByRole('button', { name: /Schwer/ }).textContent).toContain('in 1 Tag');
    expect(screen.getByRole('button', { name: /Gut/ }).textContent).toContain('in 1 Tag');
    expect(screen.getByRole('button', { name: /Leicht/ }).textContent).toContain('in 3 Tage');
  });
});
