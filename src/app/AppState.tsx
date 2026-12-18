import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Locale, Rating, Settings } from '../domain/types';
import { DEFAULT_SETTINGS } from '../domain/types';
import { systemClock, type Clock } from '../lib/clock';
import {
  createCard as createCardRepo,
  createDeck as createDeckRepo,
  deleteAllData as deleteAllDataRepo,
  deleteCard as deleteCardRepo,
  deleteDeck as deleteDeckRepo,
  gradeCard as gradeCardRepo,
  loadSnapshot,
  saveSettings as saveSettingsRepo,
  updateCard as updateCardRepo,
  updateDeck as updateDeckRepo,
  type CardInput,
  type Snapshot,
} from '../storage/repo';
import { applyMergePlan, type MergePlan } from '../storage/transfer';
import type { Card, Deck } from '../domain/types';

export interface AppStateValue {
  ready: boolean;
  error: string | null;
  snapshot: Snapshot;
  clock: Clock;
  refresh: () => Promise<void>;
  setLocale: (locale: Locale) => Promise<void>;
  updateSettings: (patch: Partial<Settings>) => Promise<void>;
  addDeck: (input: { name: string; locale: Locale }) => Promise<Deck>;
  editDeck: (deck: Deck) => Promise<Deck>;
  removeDeck: (deckId: string) => Promise<void>;
  addCard: (input: CardInput) => Promise<Card>;
  editCard: (card: Card) => Promise<Card>;
  removeCard: (cardId: string) => Promise<void>;
  grade: (cardId: string, rating: Rating) => Promise<void>;
  applyImport: (plan: MergePlan) => Promise<void>;
  removeAllData: () => Promise<void>;
}

const EMPTY_SNAPSHOT: Snapshot = {
  decks: [],
  cards: [],
  reviews: [],
  settings: { ...DEFAULT_SETTINGS },
};

const AppStateContext = createContext<AppStateValue | null>(null);

export interface AppStateProviderProps {
  children: ReactNode;
  clock?: Clock;
}

export function AppStateProvider({ children, clock = systemClock }: AppStateProviderProps) {
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY_SNAPSHOT);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const next = await loadSnapshot();
    setSnapshot(next);
    setReady(true);
  }, []);

  useEffect(() => {
    let active = true;
    loadSnapshot()
      .then((next) => {
        if (!active) return;
        setSnapshot(next);
        setReady(true);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        console.error('LernSprint: could not open local storage', cause);
        setError(cause instanceof Error ? cause.message : String(cause));
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = snapshot.settings.reducedMotion ? 'true' : 'false';
  }, [snapshot.settings.reducedMotion]);

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      await saveSettingsRepo(patch);
      await refresh();
    },
    [refresh],
  );

  const setLocale = useCallback((locale: Locale) => updateSettings({ locale }), [updateSettings]);

  const addDeck = useCallback(
    async (input: { name: string; locale: Locale }) => {
      const deck = await createDeckRepo(input, clock.now());
      await refresh();
      return deck;
    },
    [clock, refresh],
  );

  const editDeck = useCallback(
    async (deck: Deck) => {
      const updated = await updateDeckRepo(deck, clock.now());
      await refresh();
      return updated;
    },
    [clock, refresh],
  );

  const removeDeck = useCallback(
    async (deckId: string) => {
      await deleteDeckRepo(deckId);
      await refresh();
    },
    [refresh],
  );

  const addCard = useCallback(
    async (input: CardInput) => {
      const card = await createCardRepo(input, clock.now());
      await refresh();
      return card;
    },
    [clock, refresh],
  );

  const editCard = useCallback(
    async (card: Card) => {
      const updated = await updateCardRepo(card, clock.now());
      await refresh();
      return updated;
    },
    [clock, refresh],
  );

  const removeCard = useCallback(
    async (cardId: string) => {
      await deleteCardRepo(cardId);
      await refresh();
    },
    [refresh],
  );

  const grade = useCallback(
    async (cardId: string, rating: Rating) => {
      await gradeCardRepo(cardId, rating, clock.now());
      await refresh();
    },
    [clock, refresh],
  );

  const applyImport = useCallback(
    async (plan: MergePlan) => {
      await applyMergePlan(plan);
      await refresh();
    },
    [refresh],
  );

  const removeAllData = useCallback(async () => {
    await deleteAllDataRepo();
    await refresh();
  }, [refresh]);

  const value = useMemo<AppStateValue>(
    () => ({
      ready,
      error,
      snapshot,
      clock,
      refresh,
      setLocale,
      updateSettings,
      addDeck,
      editDeck,
      removeDeck,
      addCard,
      editCard,
      removeCard,
      grade,
      applyImport,
      removeAllData,
    }),
    [
      ready,
      error,
      snapshot,
      clock,
      refresh,
      setLocale,
      updateSettings,
      addDeck,
      editDeck,
      removeDeck,
      addCard,
      editCard,
      removeCard,
      grade,
      applyImport,
      removeAllData,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateValue {
  const value = useContext(AppStateContext);
  if (!value) throw new Error('useAppState must be used inside AppStateProvider');
  return value;
}
