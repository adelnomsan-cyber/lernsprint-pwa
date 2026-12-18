import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';

/**
 * Shows the offline state required by LS-04. `navigator.onLine` is only a hint,
 * so the banner is informational: the app keeps working either way.
 */
export function OfflineBanner() {
  const { t } = useI18n();
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);

  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="notice notice--warning" role="status" data-testid="offline-banner">
      <p className="notice__title">{t('status.offlineTitle')}</p>
      <p>{t('status.offlineBody')}</p>
    </div>
  );
}
