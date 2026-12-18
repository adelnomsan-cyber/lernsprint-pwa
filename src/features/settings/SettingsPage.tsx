import { useEffect, useState } from 'react';
import { useAppState } from '../../app/AppState';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { PageHeader } from '../../components/PageHeader';
import { useAnnouncer } from '../../components/Announcer';
import type { Locale } from '../../domain/types';
import { useI18n } from '../../i18n';

export function SettingsPage() {
  const { snapshot, updateSettings, removeAllData, refresh } = useAppState();
  const { t, formatNumber } = useI18n();
  const { announce } = useAnnouncer();

  const [limitInput, setLimitInput] = useState(String(snapshot.settings.dailyNewLimit));
  const [storage, setStorage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let active = true;
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((estimate) => {
          if (!active) return;
          const used = estimate.usage ?? 0;
          setStorage(`${(used / 1024).toFixed(1)} KB`);
        })
        .catch(() => {
          if (active) setStorage(null);
        });
    }
    return () => {
      active = false;
    };
  }, [snapshot.cards.length, snapshot.reviews.length]);

  async function handleLocale(locale: Locale) {
    await updateSettings({ locale });
    announce(t('common.saved'));
  }

  async function handleLimitSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number.parseInt(limitInput, 10);
    const value = Number.isFinite(parsed) ? Math.min(500, Math.max(0, parsed)) : snapshot.settings.dailyNewLimit;
    setLimitInput(String(value));
    await updateSettings({ dailyNewLimit: value });
    announce(t('common.saved'));
  }

  async function handleReducedMotion(enabled: boolean) {
    await updateSettings({ reducedMotion: enabled });
    announce(t('common.saved'));
  }

  async function confirmDeleteAll() {
    await removeAllData();
    await refresh();
    setConfirmDelete(false);
    announce(t('settings.deleteAll'));
  }

  return (
    <div className="stack">
      <PageHeader title={t('settings.title')} lead={t('settings.lead')} />

      <section className="card">
        <h2>{t('settings.languageSection')}</h2>
        <fieldset className="radio-group">
          <legend className="field__hint">{t('settings.languageHint')}</legend>
          {(['de', 'en'] as const).map((locale) => (
            <div className="radio-row" key={locale}>
              <input
                id={`locale-${locale}`}
                type="radio"
                name="locale"
                value={locale}
                checked={snapshot.settings.locale === locale}
                onChange={() => void handleLocale(locale)}
              />
              <label htmlFor={`locale-${locale}`}>
                {locale === 'de' ? t('common.german') : t('common.english')}
              </label>
            </div>
          ))}
        </fieldset>
      </section>

      <form className="card" onSubmit={handleLimitSave}>
        <h2>{t('settings.dailyNewLimit')}</h2>
        <div className="field">
          <label htmlFor="daily-new-limit">{t('settings.dailyNewLimit')}</label>
          <input
            id="daily-new-limit"
            type="number"
            min={0}
            max={500}
            step={1}
            value={limitInput}
            onChange={(event) => setLimitInput(event.target.value)}
            aria-describedby="daily-new-limit-hint"
          />
          <p className="field__hint" id="daily-new-limit-hint">
            {t('settings.dailyNewLimitHint')}
          </p>
        </div>
        <button type="submit" className="button">
          {t('common.save')}
        </button>
      </form>

      <section className="card">
        <h2>{t('settings.reducedMotion')}</h2>
        <div className="radio-row">
          <input
            id="reduced-motion"
            type="checkbox"
            checked={snapshot.settings.reducedMotion}
            onChange={(event) => void handleReducedMotion(event.target.checked)}
          />
          <label htmlFor="reduced-motion">{t('settings.reducedMotion')}</label>
        </div>
        <p className="field__hint">{t('settings.reducedMotionHint')}</p>
      </section>

      <section className="card">
        <h2>{t('settings.dataSection')}</h2>
        <p className="muted small">
          {storage === null
            ? t('settings.storageUnknown')
            : t('settings.storageEstimate', { size: storage })}
        </p>
        <p className="muted small">
          {t('decks.cardCount', { count: formatNumber(snapshot.cards.length) })} ·{' '}
          {t('decks.deckListLabel')}: {formatNumber(snapshot.decks.length)}
        </p>
        <button type="button" className="button button--danger" onClick={() => setConfirmDelete(true)}>
          {t('settings.deleteAll')}
        </button>
      </section>

      <section className="card card--muted">
        <h2>{t('settings.aboutTitle')}</h2>
        <p className="muted">{t('settings.aboutBody')}</p>
        <p className="muted small">{t('settings.version', { version: __APP_VERSION__ })}</p>
      </section>

      <ConfirmDialog
        open={confirmDelete}
        title={t('settings.deleteAllTitle')}
        confirmLabel={t('settings.deleteAll')}
        cancelLabel={t('common.cancel')}
        tone="danger"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void confirmDeleteAll()}
      >
        <p>{t('settings.deleteAllBody')}</p>
      </ConfirmDialog>
    </div>
  );
}
