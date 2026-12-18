import { Link } from 'react-router-dom';
import { useAppState } from '../../app/AppState';
import { PageHeader, Stat } from '../../components/PageHeader';
import { buildQueue } from '../../domain/queue';
import { currentStreak, reviewsInLastDays, reviewsToday, totalInLastDays } from '../../domain/stats';
import { SAMPLE_DECK_NAME } from '../../domain/sample-deck';
import { useI18n } from '../../i18n';

export function HomePage() {
  const { snapshot, clock } = useAppState();
  const { t, formatNumber } = useI18n();
  const now = clock.now();

  const queue = buildQueue({
    cards: snapshot.cards,
    reviews: snapshot.reviews,
    now,
    dailyNewLimit: snapshot.settings.dailyNewLimit,
  });
  const dueTotal = queue.due.length + queue.fresh.length;
  const today = reviewsToday(snapshot.reviews, now);
  const week = reviewsInLastDays(snapshot.reviews, now, 7);
  const sevenDays = totalInLastDays(snapshot.reviews, now, 7);
  const peak = week.reduce((highest, day) => Math.max(highest, day.count), 0);
  const streak = currentStreak(snapshot.reviews, now);
  const hasSampleDeck = snapshot.decks.some((deck) => deck.name === SAMPLE_DECK_NAME);

  return (
    <div className="stack">
      <PageHeader title={t('home.title')} lead={t('home.lead')} />

      <section aria-label={t('nav.progress')}>
        <div className="grid">
          <Stat label={t('home.dueNow')} value={formatNumber(dueTotal)} unit={t('common.cards')} />
          <Stat label={t('home.reviewedToday')} value={formatNumber(today)} unit={t('common.cards')} />
          <Stat label={t('home.lastSevenDays')} value={formatNumber(sevenDays)} unit={t('common.cards')} />
          <Stat
            label={t('home.streak')}
            value={formatNumber(streak)}
            unit={streak === 1 ? t('common.day') : t('common.days')}
          />
        </div>
      </section>

      <section className="card">
        <h2>{dueTotal === 0 ? t('home.nothingDue') : t('home.ready', { count: dueTotal })}</h2>
        <p className="muted small">
          {t('decks.dueCount', { count: queue.due.length })} · {t('decks.newCount', { count: queue.fresh.length })}
        </p>
        <div className="button-group">
          <Link className="button" to="/review">
            {t('home.startReview')}
          </Link>
          <Link className="button button--secondary" to="/decks">
            {t('home.openDecks')}
          </Link>
        </div>
      </section>

      <section className="card card--muted">
        <h2>{t('progress.chartTitle')}</h2>
        <p className="muted small">{t('progress.chartSummary', { total: sevenDays, max: peak })}</p>
        <Link to="/progress">{t('nav.progress')}</Link>
      </section>

      {hasSampleDeck ? (
        <section className="card">
          <h2>{t('app.name')} · Demo</h2>
          <p className="muted small">{t('home.sampleNote')}</p>
        </section>
      ) : null}

      <p className="muted small">{t('home.dataNote')}</p>
    </div>
  );
}
