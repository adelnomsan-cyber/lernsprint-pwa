import { useI18n } from '../i18n';
import { shortWeekdayLabel } from '../domain/days';
import type { DailyCount } from '../domain/stats';

export interface BarChartProps {
  title: string;
  days: DailyCount[];
  /** Description read by screen readers, e.g. "12 reviews in the last seven days". */
  summary: string;
  emptyLabel: string;
}

/**
 * Accessible bar chart: the bars are decorative and hidden from assistive tech,
 * the same numbers are available as a data table, and a short summary is visible
 * text for everybody.
 */
export function BarChart({ title, days, summary, emptyLabel }: BarChartProps) {
  const { t, locale, formatNumber } = useI18n();
  const max = days.reduce((highest, day) => Math.max(highest, day.count), 0);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const localeTag = locale === 'de' ? 'de-DE' : 'en-GB';

  if (total === 0) {
    return (
      <figure style={{ margin: 0 }}>
        <figcaption className="muted small">{title}</figcaption>
        <p className="muted">{emptyLabel}</p>
      </figure>
    );
  }

  return (
    <figure style={{ margin: 0 }}>
      <figcaption className="muted small">{title}</figcaption>
      <div className="chart" aria-hidden="true">
        {days.map((day) => (
          <div className="chart__column" key={day.dayKey}>
            <span className="chart__value">{formatNumber(day.count)}</span>
            <div
              className="chart__bar"
              style={{ height: `${max === 0 ? 0 : Math.max(4, Math.round((day.count / max) * 100))}%` }}
            />
          </div>
        ))}
      </div>
      <div className="chart-labels" aria-hidden="true">
        {days.map((day) => (
          <span className="chart__label" key={day.dayKey}>
            {shortWeekdayLabel(day.dayKey, localeTag)}
          </span>
        ))}
      </div>
      <p className="small muted">{summary}</p>
      <table className="visually-hidden">
        <caption>{t('progress.tableCaption')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('progress.day')}</th>
            <th scope="col">{t('progress.reviews')}</th>
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.dayKey}>
              <th scope="row">{day.dayKey}</th>
              <td>{day.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
