import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement, ReactNode } from 'react';
import { AppStateProvider, useAppState } from '../src/app/AppState';
import { AnnouncerProvider } from '../src/components/Announcer';
import { I18nProvider } from '../src/i18n';
import { fixedClock } from '../src/lib/clock';
import { saveSettings } from '../src/storage/repo';
import type { Settings } from '../src/domain/types';

export const TEST_NOW = '2026-12-18T08:00:00.000Z';

function LocaleGate({ children }: { children: ReactNode }) {
  const { snapshot, ready } = useAppState();
  if (!ready) return <p>loading</p>;
  return <I18nProvider locale={snapshot.settings.locale}>{children}</I18nProvider>;
}

export interface RenderOptions {
  route?: string;
  now?: string;
}

/** Writes settings before rendering, so the first paint already has the right locale. */
export async function seedSettings(patch: Partial<Settings>): Promise<void> {
  await saveSettings(patch);
}

export async function renderWithProviders(ui: ReactElement, options: RenderOptions = {}) {
  const clock = fixedClock(options.now ?? TEST_NOW);
  const result = render(
    <AppStateProvider clock={clock}>
      <LocaleGate>
        <AnnouncerProvider>
          <MemoryRouter initialEntries={[options.route ?? '/']}>{ui}</MemoryRouter>
        </AnnouncerProvider>
      </LocaleGate>
    </AppStateProvider>,
  );

  await waitFor(() => {
    expect(screen.queryByText('loading')).toBeNull();
  });

  return result;
}
