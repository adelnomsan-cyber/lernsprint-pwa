import { NavLink } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { OfflineBanner } from './OfflineBanner';
import { UpdatePrompt } from './UpdatePrompt';
import type { MessageKey } from '../i18n';

const NAV_ITEMS: { to: string; labelKey: MessageKey }[] = [
  { to: '/', labelKey: 'nav.home' },
  { to: '/decks', labelKey: 'nav.decks' },
  { to: '/review', labelKey: 'nav.review' },
  { to: '/progress', labelKey: 'nav.progress' },
  { to: '/data', labelKey: 'nav.data' },
  { to: '/settings', labelKey: 'nav.settings' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        {t('app.skipLink')}
      </a>
      <header className="app-header">
        <div className="app-header__inner">
          <NavLink to="/" className="brand">
            <span className="brand__mark" aria-hidden="true">
              LS
            </span>
            <span>{t('app.name')}</span>
          </NavLink>
          <nav className="main-nav" aria-label={t('nav.label')}>
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'}>
                {t(item.labelKey)}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main id="main-content" className="app-main" tabIndex={-1}>
        <div className="stack">
          <OfflineBanner />
          <UpdatePrompt />
          {children}
        </div>
      </main>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <p style={{ margin: 0 }}>
            {t('app.name')} – {t('app.tagline')}. {t('home.dataNote')}
          </p>
        </div>
      </footer>
    </div>
  );
}
