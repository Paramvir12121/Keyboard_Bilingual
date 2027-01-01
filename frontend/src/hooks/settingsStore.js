import { useSyncExternalStore } from 'react';

// The settings that were last loaded or saved, whichever page did it. The header shows them.
let current = null;
const listeners = new Set();

export const rememberSettings = (settings) => {
  current = settings;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** null until something has loaded them. */
export const useLatestSettings = () => useSyncExternalStore(subscribe, () => current);
export const hasSettings = () => current !== null;
