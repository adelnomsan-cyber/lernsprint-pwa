import { useAppState } from '../../app/AppState';
import { BarChart } from '../../components/BarChart';
import { PageHeader, Stat } from '../../components/PageHeader';
import { buildQueue } from '../../domain/queue';
import { currentStreak, reviewsInLastDays, reviewsToday, totalInLastDays } from '../../domain/stats';
import { useI18n } from '../../i18n';

export function ProgressPage() {
  const { snapshot, clock } = useAppState();
  const { t, formatNumber } = useI18n();
  const now = clock.now();

  const queue = buildQueue({
    cards: snapshot.cards,
    reviews: snapshot.reviews,
    now,
    dailyNewLimit: snapshot.settings.dailyNewLimit,
  });
  const days = reviewsInLastDays(snapshot.reviews, now, 7);
  const sevenDays = totalInLastDays(snapshot.reviews, now, 7);
  const peak = days.reduce((highest, day) => Math.max(highest, day.count), 0);
  const today = reviewsToday(snapshot.reviews, now);
  const streak = currentStreak(snapshot.reviews, now);

  return (
    <div className="stack">
      <PageHeader title={t('progress.title')} lead={t('progress.lead')} />

      <div className="grid">
        <Stat label={t('progress.dueNow')} value={formatNumber(queue.due.length)} unit={t('common.cards')} />
        <Stat label={t('progress.reviewedToday')} value={formatNumber(today)} unit={t('common.cards')} />
        <Stat label={t('progress.sevenDayTotal')} value={formatNumber(sevenDays)} unit={t('common.cards')} />
        <Stat
          label={t('progress.streak')}
          value={formatNumber(streak)}
          unit={streak === 1 ? t('common.day') : t('common.days')}
        />
      </div>

      <section className="card">
        <h2>{t('progress.chartTitle')}</h2>
        <BarChart
          title={t('progress.chartTitle')}
          days={days}
          summary={t('progress.chartSummary', { total: sevenDays, max: peak })}
          emptyLabel={t('progress.noData')}
        />
      </section>

      <p className="muted small">{t('progress.storageNote')}</p>
    </div>
  );
}
