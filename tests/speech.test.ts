import { afterEach, describe, expect, it, vi } from 'vitest';
import { pickVoice, speak, speechSupported } from '../src/lib/speech';

function voice(lang: string, localService = true): SpeechSynthesisVoice {
  return { lang, localService, name: `${lang}-voice`, default: false, voiceURI: `${lang}-voice` } as SpeechSynthesisVoice;
}

describe('pickVoice', () => {
  it('prefers an installed German voice over a remote one', () => {
    const chosen = pickVoice([voice('en-US'), voice('de-DE', false), voice('de-AT', true)]);
    expect(chosen?.lang).toBe('de-AT');
  });

  it('returns null when the device has no German voice', () => {
    expect(pickVoice([voice('en-US'), voice('fr-FR')])).toBeNull();
  });

  it('ignores the case of the language tag', () => {
    expect(pickVoice([voice('DE-de')])?.lang).toBe('DE-de');
  });
});

describe('speak', () => {
  const originalWindow = globalThis.window;

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true });
  });

  function withSynthesis(voices: SpeechSynthesisVoice[]) {
    const speak = vi.fn();
    const cancel = vi.fn();
    const utterances: SpeechSynthesisUtterance[] = [];
    class Utterance {
      text: string;
      lang = '';
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      constructor(text: string) {
        this.text = text;
        utterances.push(this as unknown as SpeechSynthesisUtterance);
      }
    }
    Object.defineProperty(globalThis, 'window', {
      value: { ...originalWindow, speechSynthesis: { speak, cancel, getVoices: () => voices }, SpeechSynthesisUtterance: Utterance },
      configurable: true,
    });
    return { speak, cancel, utterances };
  }

  it('reports no support when the browser cannot synthesise speech', () => {
    expect(speechSupported()).toBe(false);
    expect(speak('die Datenbank')).toBe(false);
  });

  it('reads the term in German with the device voice', () => {
    const { speak: synthSpeak, cancel, utterances } = withSynthesis([voice('en-US'), voice('de-DE')]);

    expect(speak('die Datenbank')).toBe(true);

    expect(cancel).toHaveBeenCalled();
    expect(synthSpeak).toHaveBeenCalledTimes(1);
    const spoken = utterances[0] as SpeechSynthesisUtterance;
    expect(spoken.text).toBe('die Datenbank');
    expect(spoken.lang).toBe('de-DE');
    expect(spoken.voice?.lang).toBe('de-DE');
  });

  it('does nothing for empty text', () => {
    const { speak: synthSpeak } = withSynthesis([voice('de-DE')]);
    expect(speak('   ')).toBe(false);
    expect(synthSpeak).not.toHaveBeenCalled();
  });
});
