import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SpeakButton } from '../src/components/SpeakButton';
import { I18nProvider } from '../src/i18n';

function renderButton() {
  return render(
    <I18nProvider locale="de">
      <SpeakButton text="die Schnittstelle" />
    </I18nProvider>,
  );
}

describe('SpeakButton', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
  });

  it('renders nothing when the device cannot speak', () => {
    renderButton();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('reads the German term when pressed', async () => {
    const synthSpeak = vi.fn();
    class Utterance {
      text: string;
      lang = '';
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(globalThis, 'window', {
      value: {
        ...originalWindow,
        speechSynthesis: { speak: synthSpeak, cancel: vi.fn(), getVoices: () => [] },
        SpeechSynthesisUtterance: Utterance,
      },
      configurable: true,
    });

    renderButton();
    const button = await screen.findByRole('button', { name: 'Aussprache abspielen: die Schnittstelle' });
    await userEvent.click(button);

    expect(synthSpeak).toHaveBeenCalledTimes(1);
  });
});
