import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import type { Locale } from '../domain/types';
import { de } from './de';
import { en } from './en';
import type { MessageKey, Messages } from './types';

const DICTIONARIES: Record<Locale, Messages> = { de, en };

export type TranslateVars = Record<string, string | number>;

/** Pure lookup, so tests can assert copy without mounting React. */
export function translate(locale: Locale, key: MessageKey, vars?: TranslateVars): string {
  const dictionary = DICTIONARIES[locale] ?? de;
  const [section, entry] = key.split('.') as [keyof Messages, string];
  const sectionMessages = dictionary[section] as Record<string, string> | undefined;
  const template = sectionMessages?.[entry] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

export interface I18nValue {
  locale: Locale;
  t: (key: MessageKey, vars?: TranslateVars) => string;
  formatNumber: (value: number) => string;
  formatDate: (iso: string, options?: Intl.DateTimeFormatOptions) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const t = useCallback(
    (key: MessageKey, vars?: TranslateVars) => translate(locale, key, vars),
    [locale],
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<I18nValue>(
    () => ({
      locale,
      t,
      formatNumber: (input: number) => new Intl.NumberFormat(locale === 'de' ? 'de-DE' : 'en-GB').format(input),
      formatDate: (iso: string, options?: Intl.DateTimeFormatOptions) =>
        new Intl.DateTimeFormat(locale === 'de' ? 'de-DE' : 'en-GB', {
          dateStyle: 'medium',
          ...options,
        }).format(new Date(iso)),
    }),
    [locale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}

export type { MessageKey, Messages };
