import { Suspense, lazy, useEffect, useRef } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from './components/AppShell';
import { AnnouncerProvider } from './components/Announcer';
import { AppStateProvider, useAppState } from './app/AppState';
import { I18nProvider, useI18n } from './i18n';
import { HomePage } from './features/home/HomePage';
import { ReviewPage } from './features/review/ReviewPage';

// Non-critical routes are code-split so the review path stays small.
const DecksPage = lazy(() => import('./features/decks/DecksPage').then((module) => ({ default: module.DecksPage })));
const DeckEditorPage = lazy(() =>
  import('./features/decks/DeckEditorPage').then((module) => ({ default: module.DeckEditorPage })),
);
const ProgressPage = lazy(() =>
  import('./features/progress/ProgressPage').then((module) => ({ default: module.ProgressPage })),
);
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage').then((module) => ({ default: module.SettingsPage })),
);
const DataPage = lazy(() => import('./features/settings/DataPage').then((module) => ({ default: module.DataPage })));

function RouteFocusAndTitle() {
  const location = useLocation();
  const { t } = useI18n();
  const firstRender = useRef(true);

  useEffect(() => {
    const titles: Record<string, string> = {
      '/': t('home.title'),
      '/decks': t('decks.title'),
      '/review': t('review.title'),
      '/progress': t('progress.title'),
      '/settings': t('settings.title'),
      '/data': t('data.title'),
    };
    document.title = `${titles[location.pathname] ?? t('app.name')} · ${t('app.name')}`;

    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const heading = document.querySelector<HTMLElement>('[data-route-heading]');
    heading?.focus();
  }, [location.pathname, t]);

  return null;
}

function LoadingFallback() {
  const { t } = useI18n();
  return (
    <p role="status" className="muted">
      {t('app.loading')}
    </p>
  );
}

function AppRoutes() {
  const { ready, error } = useAppState();
  const { t } = useI18n();

  if (!ready) return <LoadingFallback />;

  return (
    <AppShell>
      {error ? (
        <div className="notice notice--error" role="alert">
          <p className="notice__title">{t('errors.storageUnavailable')}</p>
          <p className="mono">{error}</p>
        </div>
      ) : null}
      <Suspense fallback={<LoadingFallback />}>
        <RouteFocusAndTitle />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/decks" element={<DecksPage />} />
          <Route path="/decks/:deckId" element={<DeckEditorPage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/data" element={<DataPage />} />
          <Route
            path="*"
            element={
              <div className="stack">
                <h1 data-route-heading tabIndex={-1}>
                  {t('app.name')}
                </h1>
                <p className="muted">404</p>
                <a className="button button--secondary" href="#/">
                  {t('nav.home')}
                </a>
              </div>
            }
          />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

function LocalizedApp() {
  const { snapshot } = useAppState();
  return (
    <I18nProvider locale={snapshot.settings.locale}>
      <AnnouncerProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </AnnouncerProvider>
    </I18nProvider>
  );
}

export function App() {
  return (
    <AppStateProvider>
      <LocalizedApp />
    </AppStateProvider>
  );
}
