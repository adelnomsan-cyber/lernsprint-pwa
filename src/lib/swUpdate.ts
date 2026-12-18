type Listener = () => void;

interface UpdateState {
  needRefresh: boolean;
  applying: boolean;
}

let state: UpdateState = { needRefresh: false, applying: false };
let updateServiceWorker: ((reloadPage?: boolean) => Promise<void>) | null = null;
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): UpdateState {
  return state;
}

/** Called by the service-worker registration in main.tsx when a new build is waiting. */
export function markNeedRefresh(update: (reloadPage?: boolean) => Promise<void>): void {
  updateServiceWorker = update;
  state = { ...state, needRefresh: true };
  emit();
}

export async function applyUpdate(): Promise<void> {
  if (!updateServiceWorker) return;
  state = { ...state, applying: true };
  emit();
  await updateServiceWorker(true);
}

export function dismissUpdate(): void {
  state = { ...state, needRefresh: false };
  emit();
}

/** Test helper: resets module state between cases. */
export function resetUpdateStateForTests(): void {
  state = { needRefresh: false, applying: false };
  updateServiceWorker = null;
  listeners.clear();
}
