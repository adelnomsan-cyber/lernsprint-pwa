/**
 * The single place the app reads wall-clock time. Tests inject a fixed clock
 * through the provider, so review scheduling is reproducible.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

export function fixedClock(iso: string): Clock {
  const frozen = new Date(iso);
  return { now: () => new Date(frozen.getTime()) };
}
