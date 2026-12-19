import { useCallback, useState } from 'react';
import { useI18n } from '../i18n';
import { speak, speechSupported } from '../lib/speech';

interface SpeakButtonProps {
  /** The German term to read aloud. */
  text: string;
  className?: string;
}

/**
 * Reads a card's German term with the device voice. Rendered only when the
 * browser can speak, so a device without speech synthesis shows no dead button.
 */
export function SpeakButton({ text, className }: SpeakButtonProps) {
  const { t } = useI18n();
  // The app is client-rendered, so the capability is known on the first paint.
  const [supported] = useState(speechSupported);

  const handleClick = useCallback(() => {
    speak(text);
  }, [text]);

  if (!supported) return null;

  return (
    <button
      type="button"
      className={`button button--ghost speak-button${className ? ` ${className}` : ''}`}
      onClick={handleClick}
      aria-label={t('speech.play', { text })}
      title={t('speech.play', { text })}
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <path
          d="M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zm-2.5-8.8v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"
          fill="currentColor"
        />
      </svg>
    </button>
  );
}
