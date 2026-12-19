/**
 * Pronunciation for German vocabulary, using the speech synthesis the device
 * already has. No network request, no account, no audio files in the bundle:
 * the phone's own German voice reads the word.
 */

export interface SpeakOptions {
  lang?: string;
  rate?: number;
}

/** Picks a German voice from what the device offers, preferring an installed one. */
export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  lang = 'de',
): SpeechSynthesisVoice | null {
  const matching = voices.filter((voice) => (voice.lang ?? '').toLowerCase().startsWith(lang));
  if (matching.length === 0) return null;
  return matching.find((voice) => voice.localService) ?? matching[0] ?? null;
}

export function speechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

/**
 * Speaks one term. Returns false when the device cannot speak at all, so the
 * caller can hide the control instead of offering a button that does nothing.
 */
export function speak(text: string, options: SpeakOptions = {}): boolean {
  const value = text.trim();
  if (!value || !speechSupported()) return false;
  const synthesis = window.speechSynthesis;
  synthesis.cancel();
  const utterance = new window.SpeechSynthesisUtterance(value);
  utterance.lang = options.lang ?? 'de-DE';
  utterance.rate = options.rate ?? 0.9;
  const voice = pickVoice(synthesis.getVoices());
  if (voice) utterance.voice = voice;
  synthesis.speak(utterance);
  return true;
}
