/**
 * Local calendar-day helpers. Review counts use the *displayed* local day
 * (specification page 13), while timestamps stay UTC.
 */

export function localDayKey(date: Date, timeZone?: string): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function localDayKeyFromIso(iso: string, timeZone?: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return localDayKey(date, timeZone);
}

/** The last `count` local days, oldest first, ending with the day of `now`. */
export function lastLocalDays(now: Date, count: number, timeZone?: string): string[] {
  const days: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const shifted = new Date(now.getTime() - offset * 86_400_000);
    days.push(localDayKey(shifted, timeZone));
  }
  return days;
}

export function shortWeekdayLabel(dayKey: string, locale: string, timeZone?: string): string {
  const date = new Date(`${dayKey}T12:00:00Z`);
  return new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone }).format(date);
}
