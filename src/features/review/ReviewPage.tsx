import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppState';
import { PageHeader } from '../../components/PageHeader';
import { useAnnouncer } from '../../components/Announcer';
import { SpeakButton } from '../../components/SpeakButton';
import { buildQueue, sessionCards } from '../../domain/queue';
import { previewInterval } from '../../domain/scheduling';
import { RATINGS, type Card, type Rating } from '../../domain/types';
import { useI18n } from '../../i18n';

const RATING_CLASS: Record<Rating, string> = {
  again: 'rating-button--again',
  hard: 'rating-button--hard',
  good: 'rating-button--good',
  easy: 'rating-button--easy',
};

const RATING_LABEL_KEY = {
  again: 'review.again',
  hard: 'review.hard',
  good: 'review.good',
  easy: 'review.easy',
} as const;

export function ReviewPage() {
  const { snapshot, clock, grade } = useAppState();
  const { t } = useI18n();
  const { announce } = useAnnouncer();

  const [deckFilter, setDeckFilter] = useState('all');
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reviewedInSession, setReviewedInSession] = useState(0);

  const cardsForScope = useMemo(
    () =>
      deckFilter === 'all'
        ? snapshot.cards
        : snapshot.cards.filter((card) => card.deckId === deckFilter),
    [snapshot.cards, deckFilter],
  );

  const [epoch, setEpoch] = useState(0);

  /**
   * The session is a snapshot taken when it starts: grading a card must not
   * rebuild the queue under the user, so it is only refreshed when the deck
   * filter changes or the user asks for a new session.
   */
  const sessionIds = useMemo(() => {
    const queue = buildQueue({
      cards: cardsForScope,
      reviews: snapshot.reviews,
      now: clock.now(),
      dailyNewLimit: snapshot.settings.dailyNewLimit,
    });
    return sessionCards(queue).map((card) => card.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckFilter, epoch]);

  const restartSession = useCallback(() => {
    setEpoch((current) => current + 1);
    setIndex(0);
    setRevealed(false);
    setReviewedInSession(0);
  }, []);

  const currentCard: Card | undefined = snapshot.cards.find((card) => card.id === sessionIds[index]);

  const total = sessionIds.length;
  const finished = index >= sessionIds.length;
  const empty = sessionIds.length === 0;

  const handleGrade = useCallback(
    async (rating: Rating) => {
      if (!currentCard || submitting) return;
      setSubmitting(true);
      try {
        await grade(currentCard.id, rating);
        const preview = previewInterval(currentCard.intervalDays, rating);
        const when =
          rating === 'again'
            ? t('review.againPreview')
            : t('review.intervalPreview', {
                interval: `${preview} ${preview === 1 ? t('common.day') : t('common.days')}`,
              });
        announce(t('review.graded', { rating: t(RATING_LABEL_KEY[rating]), when }));
        setReviewedInSession((count) => count + 1);
        setRevealed(false);
        setIndex((current) => current + 1);
      } finally {
        setSubmitting(false);
      }
    },
    [announce, currentCard, grade, submitting, t],
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      const target = event.target as HTMLElement;
      if (['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'A'].includes(target.tagName)) return;
      if (event.key === ' ' && currentCard && !revealed) {
        event.preventDefault();
        setRevealed(true);
        return;
      }
      if (revealed && ['1', '2', '3', '4'].includes(event.key)) {
        const rating = RATINGS[Number(event.key) - 1];
        if (rating) {
          event.preventDefault();
          void handleGrade(rating);
        }
      }
    },
    [currentCard, revealed, handleGrade],
  );

  return (
    <div className="stack">
      <PageHeader title={t('review.title')} lead={t('review.lead')} />

      <div className="field">
        <label htmlFor="review-deck-filter">{t('review.deckFilter')}</label>
        <select
          id="review-deck-filter"
          value={deckFilter}
          onChange={(event) => {
            setDeckFilter(event.target.value);
            restartSession();
          }}
        >
          <option value="all">{t('review.allDecks')}</option>
          {snapshot.decks.map((deck) => (
            <option key={deck.id} value={deck.id}>
              {deck.name}
            </option>
          ))}
        </select>
      </div>

      {empty ? (
        <div className="card">
          <h2>{t('review.empty')}</h2>
          <p className="muted">{t('review.emptyBody')}</p>
          <div className="button-group">
            <Link className="button button--secondary" to="/decks">
              {t('review.goToDecks')}
            </Link>
            <Link className="button button--ghost" to="/progress">
              {t('nav.progress')}
            </Link>
          </div>
        </div>
      ) : null}

      {finished && total > 0 ? (
        <div className="card">
          <h2>{t('review.sessionDone')}</h2>
          <p>{t('review.sessionDoneBody', { count: reviewedInSession })}</p>
          <div className="button-group">
            <button type="button" className="button" onClick={restartSession}>
              {t('review.startAgain')}
            </button>
            <Link className="button button--secondary" to="/progress">
              {t('nav.progress')}
            </Link>
          </div>
        </div>
      ) : null}

      {currentCard ? (
        <div onKeyDown={handleKeyDown} className="stack">
          <div className="cluster" style={{ justifyContent: 'space-between' }}>
            <p className="muted small" style={{ margin: 0 }}>
              {t('review.counter', { current: index + 1, total })}
            </p>
            <p className="muted small" style={{ margin: 0 }}>
              {currentCard.intervalDays === 0 && reviewedInSession === 0 ? t('review.newCard') : t('review.dueCard')}
            </p>
          </div>
          <div
            className="progress-bar"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={index}
            aria-label={t('review.cardsLeft', { count: total - index })}
          >
            <div
              className="progress-bar__fill"
              style={{ width: `${total === 0 ? 0 : Math.round((index / total) * 100)}%` }}
            />
          </div>

          <article className="review-card" aria-labelledby="review-question" tabIndex={0}>
            <p className="review-card__label">{t('review.question')}</p>
            <div className="review-card__headline">
              <h2 className="review-card__front" id="review-question">
                {currentCard.front}
              </h2>
              <SpeakButton text={currentCard.front} />
            </div>
            {currentCard.tags.length > 0 ? (
              <p className="cluster" style={{ margin: 0 }}>
                {currentCard.tags.map((tag) => (
                  <span className="badge" key={tag}>
                    {tag}
                  </span>
                ))}
              </p>
            ) : null}

            {revealed ? (
              <div className="stack stack--tight">
                <p className="review-card__label">{t('review.answer')}</p>
                <div className="review-card__headline">
                  <p className="review-card__back">{currentCard.back}</p>
                  <SpeakButton text={currentCard.front} />
                </div>
              </div>
            ) : (
              <button type="button" className="button" onClick={() => setRevealed(true)}>
                {t('review.showAnswer')}
              </button>
            )}
          </article>

          {revealed ? (
            <section aria-labelledby="rating-title" className="stack stack--tight">
              <h2 id="rating-title" className="small" style={{ margin: 0 }}>
                {t('review.rateTitle')}
              </h2>
              <div className="rating-grid">
                {RATINGS.map((rating) => {
                  const nextInterval = previewInterval(currentCard.intervalDays, rating);
                  const label =
                    rating === 'again'
                      ? t('review.againPreview')
                      : t('review.intervalPreview', {
                          interval: `${nextInterval} ${nextInterval === 1 ? t('common.day') : t('common.days')}`,
                        });
                  return (
                    <button
                      key={rating}
                      type="button"
                      className={`rating-button ${RATING_CLASS[rating]}`}
                      onClick={() => void handleGrade(rating)}
                      disabled={submitting}
                      aria-describedby={`rating-${rating}-hint`}
                    >
                      <span>{t(RATING_LABEL_KEY[rating])}</span>
                      <small id={`rating-${rating}-hint`}>{label}</small>
                    </button>
                  );
                })}
              </div>
              <p className="muted small">{t('review.shortcutHint')}</p>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
