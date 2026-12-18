import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

interface AnnouncerValue {
  /** Politely announces a message to screen readers without moving focus. */
  announce: (message: string) => void;
}

const AnnouncerContext = createContext<AnnouncerValue | null>(null);

export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const counter = useRef(0);

  const announce = useCallback((next: string) => {
    counter.current += 1;
    // A trailing zero-width space makes repeated identical messages announce again.
    setMessage(`${next}${counter.current % 2 === 0 ? '\u200b' : ''}`);
  }, []);

  const value = useMemo(() => ({ announce }), [announce]);

  return (
    <AnnouncerContext.Provider value={value}>
      {children}
      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true" data-testid="live-region">
        {message}
      </div>
    </AnnouncerContext.Provider>
  );
}

export function useAnnouncer(): AnnouncerValue {
  const value = useContext(AnnouncerContext);
  if (!value) return { announce: () => undefined };
  return value;
}
