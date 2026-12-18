import { useSyncExternalStore } from 'react';
import { useI18n } from '../i18n';
import { applyUpdate, dismissUpdate, getSnapshot, subscribe } from '../lib/swUpdate';

/**
 * Update notification required by LS-04. The service worker never activates a
 * new build on its own: the user decides, so a review in progress is not reloaded.
 */
export function UpdatePrompt() {
  const { t } = useI18n();
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  if (!state.needRefresh) return null;

  return (
    <div className="notice notice--warning" role="status">
      <p className="notice__title">{t('status.updateTitle')}</p>
      <p>{t('status.updateBody')}</p>
      <div className="button-group">
        <button type="button" className="button" onClick={() => void applyUpdate()} disabled={state.applying}>
          {t('status.updateNow')}
        </button>
        <button type="button" className="button button--ghost" onClick={dismissUpdate}>
          {t('status.later')}
        </button>
      </div>
    </div>
  );
}
