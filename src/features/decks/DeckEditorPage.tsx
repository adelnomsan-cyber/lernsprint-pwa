import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppState } from '../../app/AppState';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PageHeader } from '../../components/PageHeader';
import { useAnnouncer } from '../../components/Announcer';
import { LIMITS } from '../../storage/schema';
import type { Card, Locale } from '../../domain/types';
import { SpeakButton } from '../../components/SpeakButton';
import { useI18n } from '../../i18n';

const PAGE_SIZE = 20;

interface CardFormState {
  front: string;
  back: string;
  tags: string;
}

const EMPTY_FORM: CardFormState = { front: '', back: '', tags: '' };

export function DeckEditorPage() {
  const { deckId = '' } = useParams();
  const { snapshot, addCard, editCard, removeCard, editDeck, removeDeck } = useAppState();
  const { t, formatDate } = useI18n();
  const { announce } = useAnnouncer();
  const navigate = useNavigate();

  const deck = snapshot.decks.find((candidate) => candidate.id === deckId);
  const cards = useMemo(
    () =>
      snapshot.cards
        .filter((card) => card.deckId === deckId)
        .sort((a, b) => a.front.localeCompare(b.front)),
    [snapshot.cards, deckId],
  );

  const [form, setForm] = useState<CardFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [pendingDeleteCard, setPendingDeleteCard] = useState<Card | null>(null);
  const [deckDeleteOpen, setDeckDeleteOpen] = useState(false);
  const [deckName, setDeckName] = useState(deck?.name ?? '');
  const [deckLocale, setDeckLocale] = useState<Locale>(deck?.locale ?? 'de');
  const [saving, setSaving] = useState(false);

  if (!deck) {
    return (
      <div className="stack">
        <PageHeader title={t('editor.title')} />
        <div className="notice notice--error" role="alert">
          <p className="notice__title">{t('editor.notFound')}</p>
          <Link className="button button--secondary" to="/decks">
            {t('common.back')}
          </Link>
        </div>
      </div>
    );
  }

  function parseTags(raw: string): string[] {
    return raw
      .split(',')
      .map((tag) => tag.trim().toLowerCase())
      .filter((tag) => tag.length > 0);
  }

  function validate(): string | null {
    if (form.front.trim().length === 0 || form.front.length > LIMITS.frontLength) {
      return t('editor.validationFront');
    }
    if (form.back.trim().length === 0 || form.back.length > LIMITS.backLength) {
      return t('editor.validationBack');
    }
    const tags = parseTags(form.tags);
    if (tags.length > LIMITS.tagsPerCard || tags.some((tag) => tag.length > LIMITS.tagLength)) {
      return t('editor.validationTags');
    }
    return null;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validate();
    if (problem) {
      setFormError(problem);
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      if (editingId) {
        const existing = cards.find((card) => card.id === editingId);
        if (existing) {
          await editCard({
            ...existing,
            front: form.front.trim(),
            back: form.back.trim(),
            tags: parseTags(form.tags),
          });
        }
      } else {
        await addCard({
          deckId,
          front: form.front.trim(),
          back: form.back.trim(),
          tags: parseTags(form.tags),
        });
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      announce(t('editor.saved'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeckSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deck) return;
    const trimmed = deckName.trim();
    if (trimmed.length === 0 || trimmed.length > LIMITS.deckNameLength) {
      announce(t('decks.validationName'));
      return;
    }
    await editDeck({ ...deck, name: trimmed, locale: deckLocale });
    announce(t('common.saved'));
  }

  async function confirmCardDelete() {
    if (!pendingDeleteCard) return;
    await removeCard(pendingDeleteCard.id);
    announce(t('editor.deleted'));
    setPendingDeleteCard(null);
    if (editingId === pendingDeleteCard.id) {
      setEditingId(null);
      setForm(EMPTY_FORM);
    }
  }

  async function handleDeckDelete() {
    await removeDeck(deckId);
    setDeckDeleteOpen(false);
    navigate('/decks');
  }

  return (
    <div className="stack">
      <PageHeader
        title={deck.name}
        lead={t('editor.title')}
        actions={
          <Link className="button button--secondary" to="/decks">
            {t('common.back')}
          </Link>
        }
      />

      <form className="card" onSubmit={handleDeckSave} noValidate>
        <h2>{t('editor.deckName')}</h2>
        <div className="field">
          <label htmlFor="edit-deck-name">{t('decks.name')}</label>
          <input
            id="edit-deck-name"
            type="text"
            value={deckName}
            maxLength={LIMITS.deckNameLength}
            onChange={(event) => setDeckName(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="edit-deck-locale">{t('decks.locale')}</label>
          <select
            id="edit-deck-locale"
            value={deckLocale}
            onChange={(event) => setDeckLocale(event.target.value === 'en' ? 'en' : 'de')}
          >
            <option value="de">{t('common.german')}</option>
            <option value="en">{t('common.english')}</option>
          </select>
        </div>
        <div className="button-group">
          <button type="submit" className="button">
            {t('common.save')}
          </button>
          <button type="button" className="button button--danger" onClick={() => setDeckDeleteOpen(true)}>
            {t('decks.deleteDeck')}
          </button>
        </div>
      </form>

      <form className="card" onSubmit={handleSubmit} noValidate>
        <h2>{editingId ? t('editor.editCard') : t('editor.addCard')}</h2>
        <div className="field">
          <label htmlFor="card-front">{t('editor.front')}</label>
          <input
            id="card-front"
            type="text"
            value={form.front}
            maxLength={LIMITS.frontLength}
            onChange={(event) => setForm((current) => ({ ...current, front: event.target.value }))}
            aria-invalid={formError !== null}
            aria-describedby={formError ? 'card-form-error' : undefined}
          />
        </div>
        <div className="field">
          <label htmlFor="card-back">{t('editor.back')}</label>
          <textarea
            id="card-back"
            value={form.back}
            maxLength={LIMITS.backLength}
            onChange={(event) => setForm((current) => ({ ...current, back: event.target.value }))}
            aria-invalid={formError !== null}
            aria-describedby={formError ? 'card-form-error' : undefined}
          />
        </div>
        <div className="field">
          <label htmlFor="card-tags">{t('editor.tags')}</label>
          <input
            id="card-tags"
            type="text"
            value={form.tags}
            onChange={(event) => setForm((current) => ({ ...current, tags: event.target.value }))}
            aria-describedby="card-tags-hint"
          />
          <p className="field__hint" id="card-tags-hint">
            {t('editor.tagsHint')}
          </p>
        </div>
        {formError ? (
          <p className="error-text" id="card-form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <div className="button-group">
          <button type="submit" className="button" disabled={saving}>
            {t('editor.saveCard')}
          </button>
          {editingId ? (
            <button
              type="button"
              className="button button--ghost"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
                setFormError(null);
              }}
            >
              {t('editor.cancelEdit')}
            </button>
          ) : null}
        </div>
      </form>

      <section>
        <h2>{t('editor.cardList')}</h2>
        {cards.length === 0 ? (
          <p className="muted">{t('editor.empty')}</p>
        ) : (
          <>
            <p className="muted small" aria-live="polite">
              {t('editor.showing', { shown: Math.min(visible, cards.length), total: cards.length })}
            </p>
            <ul className="card-list">
              {cards.slice(0, visible).map((card) => (
                <li className="card-row" key={card.id}>
                  <div className="card-row__headline">
                    <p className="card-row__front">{card.front}</p>
                    <SpeakButton text={card.front} />
                  </div>
                  <p className="card-row__back">{card.back}</p>
                  {card.tags.length > 0 ? (
                    <p className="card-row__tags">
                      {card.tags.map((tag) => (
                        <span className="badge" key={tag}>
                          {tag}
                        </span>
                      ))}
                    </p>
                  ) : null}
                  <p className="muted small">
                    {t('editor.nextDue')}: {formatDate(card.dueAt, { dateStyle: 'medium', timeStyle: 'short' })} ·{' '}
                    {card.intervalDays} {t('common.days')}
                  </p>
                  <div className="button-group">
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={() => {
                        setEditingId(card.id);
                        setForm({ front: card.front, back: card.back, tags: card.tags.join(', ') });
                        setFormError(null);
                        document.getElementById('card-front')?.focus();
                      }}
                    >
                      {t('common.edit')}
                    </button>
                    <button
                      type="button"
                      className="button button--ghost"
                      onClick={() => setPendingDeleteCard(card)}
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            {visible < cards.length ? (
              <button
                type="button"
                className="button button--secondary"
                onClick={() => setVisible((current) => current + PAGE_SIZE)}
              >
                {t('editor.loadMore')}
              </button>
            ) : null}
          </>
        )}
      </section>

      <ConfirmDialog
        open={pendingDeleteCard !== null}
        title={t('editor.deleteCardTitle')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        tone="danger"
        onCancel={() => setPendingDeleteCard(null)}
        onConfirm={() => void confirmCardDelete()}
      >
        <p>{t('editor.deleteCardBody')}</p>
        {pendingDeleteCard ? <p className="mono">{pendingDeleteCard.front}</p> : null}
      </ConfirmDialog>

      <ConfirmDialog
        open={deckDeleteOpen}
        title={t('decks.deleteDeckTitle')}
        confirmLabel={t('decks.deleteConfirm')}
        cancelLabel={t('common.cancel')}
        tone="danger"
        onCancel={() => setDeckDeleteOpen(false)}
        onConfirm={() => void handleDeckDelete()}
      >
        <p>
          {t('decks.deleteDeckBody', {
            name: deck.name,
            cards: cards.length,
            reviews: snapshot.reviews.filter((review) => cards.some((card) => card.id === review.cardId)).length,
          })}
        </p>
      </ConfirmDialog>
    </div>
  );
}
