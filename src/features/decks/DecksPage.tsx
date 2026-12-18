import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from '../../app/AppState';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PageHeader } from '../../components/PageHeader';
import { useAnnouncer } from '../../components/Announcer';
import { buildQueue } from '../../domain/queue';
import type { Deck, Locale } from '../../domain/types';
import { useI18n } from '../../i18n';

export function DecksPage() {
  const { snapshot, clock, addDeck, removeDeck } = useAppState();
  const { t, formatNumber } = useI18n();
  const { announce } = useAnnouncer();
  const navigate = useNavigate();

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [locale, setLocale] = useState<Locale>('de');
  const [formError, setFormError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [tag, setTag] = useState('all');
  const [pendingDelete, setPendingDelete] = useState<Deck | null>(null);

  const now = clock.now();
  const queue = buildQueue({
    cards: snapshot.cards,
    reviews: snapshot.reviews,
    now,
    dailyNewLimit: snapshot.settings.dailyNewLimit,
  });
  const dueIds = new Set([...queue.due, ...queue.fresh].map((card) => card.id));
  const reviewedIds = new Set(snapshot.reviews.map((review) => review.cardId));

  const tags = useMemo(() => {
    const all = new Set<string>();
    for (const card of snapshot.cards) for (const cardTag of card.tags) all.add(cardTag);
    return [...all].sort();
  }, [snapshot.cards]);

  const deckById = useMemo(
    () => new Map(snapshot.decks.map((deck) => [deck.id, deck])),
    [snapshot.decks],
  );

  const matches = useMemo(() => {
    const term = search.trim().toLowerCase();
    return snapshot.cards.filter((card) => {
      const tagMatch = tag === 'all' || card.tags.includes(tag);
      if (!tagMatch) return false;
      if (term.length === 0) return search.trim().length > 0 || tag !== 'all';
      return (
        card.front.toLowerCase().includes(term) ||
        card.back.toLowerCase().includes(term) ||
        card.tags.some((cardTag) => cardTag.includes(term))
      );
    });
  }, [snapshot.cards, search, tag]);

  const searching = search.trim().length > 0 || tag !== 'all';

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setFormError(t('decks.nameRequired'));
      return;
    }
    if (trimmed.length > 120) {
      setFormError(t('decks.validationName'));
      return;
    }
    setFormError(null);
    const deck = await addDeck({ name: trimmed, locale });
    setName('');
    setShowCreate(false);
    announce(`${t('decks.createDeck')}: ${deck.name}`);
    navigate(`/decks/${deck.id}`);
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    await removeDeck(pendingDelete.id);
    announce(`${t('decks.deleteDeck')}: ${pendingDelete.name}`);
    setPendingDelete(null);
  }

  return (
    <div className="stack">
      <PageHeader
        title={t('decks.title')}
        lead={t('decks.lead')}
        actions={
          <button type="button" className="button" onClick={() => setShowCreate((open) => !open)}>
            {t('decks.newDeck')}
          </button>
        }
      />

      {showCreate ? (
        <form className="card" onSubmit={handleCreate} noValidate>
          <h2>{t('decks.newDeck')}</h2>
          <div className="field">
            <label htmlFor="deck-name">{t('decks.name')}</label>
            <input
              id="deck-name"
              name="name"
              type="text"
              value={name}
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
              placeholder={t('decks.namePlaceholder')}
              aria-invalid={formError !== null}
              aria-describedby={formError ? 'deck-name-error' : undefined}
              required
            />
            {formError ? (
              <p className="error-text" id="deck-name-error" role="alert">
                {formError}
              </p>
            ) : null}
          </div>
          <div className="field">
            <label htmlFor="deck-locale">{t('decks.locale')}</label>
            <select
              id="deck-locale"
              value={locale}
              onChange={(event) => setLocale(event.target.value === 'en' ? 'en' : 'de')}
            >
              <option value="de">{t('common.german')}</option>
              <option value="en">{t('common.english')}</option>
            </select>
          </div>
          <div className="button-group">
            <button type="submit" className="button">
              {t('decks.createDeck')}
            </button>
            <button type="button" className="button button--ghost" onClick={() => setShowCreate(false)}>
              {t('common.cancel')}
            </button>
          </div>
        </form>
      ) : null}

      <section className="card">
        <h2>{t('common.search')}</h2>
        <div className="field">
          <label htmlFor="card-search">{t('decks.searchLabel')}</label>
          <input
            id="card-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('decks.searchPlaceholder')}
          />
        </div>
        <div className="field">
          <label htmlFor="tag-filter">{t('decks.tagFilter')}</label>
          <select id="tag-filter" value={tag} onChange={(event) => setTag(event.target.value)}>
            <option value="all">{t('decks.allTags')}</option>
            {tags.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        {searching ? (
          <div aria-live="polite">
            <p className="muted small">{t('decks.resultsCount', { count: matches.length })}</p>
            {matches.length === 0 ? (
              <p>{t('decks.noResults')}</p>
            ) : (
              <ul className="card-list">
                {matches.slice(0, 50).map((card) => (
                  <li className="card-row" key={card.id}>
                    <p className="card-row__front">{card.front}</p>
                    <p className="card-row__back">{card.back}</p>
                    <p className="muted small">
                      {deckById.get(card.deckId)?.name ?? '—'} · {card.tags.join(', ')}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </section>

      <section>
        <h2>{t('decks.deckListLabel')}</h2>
        {snapshot.decks.length === 0 ? (
          <div className="card">
            <p>{t('decks.empty')}</p>
            <p className="muted">{t('decks.emptyHint')}</p>
          </div>
        ) : (
          <ul className="deck-list" aria-label={t('decks.deckListLabel')}>
            {snapshot.decks.map((deck) => {
              const cards = snapshot.cards.filter((card) => card.deckId === deck.id);
              const due = cards.filter((card) => dueIds.has(card.id)).length;
              const fresh = cards.filter((card) => !reviewedIds.has(card.id)).length;
              return (
                <li className="deck-item" key={deck.id}>
                  <div>
                    <h3 className="deck-item__name">{deck.name}</h3>
                    <p className="deck-item__meta">
                      <span className="badge">{t('decks.cardCount', { count: formatNumber(cards.length) })}</span>
                      <span className="badge badge--primary">{t('decks.dueCount', { count: formatNumber(due) })}</span>
                      <span className="badge">{t('decks.newCount', { count: formatNumber(fresh) })}</span>
                      <span>{deck.locale === 'de' ? t('common.german') : t('common.english')}</span>
                    </p>
                  </div>
                  <div className="button-group">
                    <Link className="button button--secondary" to={`/decks/${deck.id}`}>
                      {t('decks.edit')}
                    </Link>
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={() => setPendingDelete(deck)}
                    >
                      {t('decks.deleteDeck')}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={pendingDelete !== null}
        title={t('decks.deleteDeckTitle')}
        confirmLabel={t('decks.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        tone="danger"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      >
        <p>
          {t('decks.deleteDeckBody', {
            name: pendingDelete?.name ?? '',
            cards: pendingDelete ? snapshot.cards.filter((card) => card.deckId === pendingDelete.id).length : 0,
            reviews: pendingDelete
              ? snapshot.reviews.filter((review) =>
                  snapshot.cards.some((card) => card.deckId === pendingDelete.id && card.id === review.cardId),
                ).length
              : 0,
          })}
        </p>
      </ConfirmDialog>
    </div>
  );
}
