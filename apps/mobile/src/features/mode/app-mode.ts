import { useSyncExternalStore } from 'react';

import { readItem, writeItem } from '@homecare/shared/lib';

/**
 * One app, two modes (like inDrive's driver mode): customers order and book; riders and ustaads
 * switch to partner mode to apply, go online and take jobs. The choice is kept on this phone.
 */
export type AppMode = 'customer' | 'partner';

const KEY = 'homecare.appMode';
const listeners = new Set<() => void>();
let mode: AppMode = readItem(KEY) === 'partner' ? 'partner' : 'customer';

export function getAppMode(): AppMode {
  return mode;
}

export function setAppMode(next: AppMode) {
  if (next === mode) return;
  mode = next;
  writeItem(KEY, next);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAppMode(): AppMode {
  return useSyncExternalStore(subscribe, getAppMode, getAppMode);
}
