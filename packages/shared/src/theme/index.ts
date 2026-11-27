import { useSyncExternalStore } from 'react';
import { Appearance, useColorScheme } from 'react-native';

import { readItem, writeItem } from '../lib/storage';
import { colors, type ColorScheme, type Colors } from './tokens';

export * from './tokens';

/** The theme the person picked in the menu, or null to follow the phone. Kept on this phone. */
export type ThemePreference = ColorScheme | null;

const THEME_KEY = 'homecare.theme';
const listeners = new Set<() => void>();
const stored = readItem(THEME_KEY);
let preference: ThemePreference = stored === 'light' || stored === 'dark' ? stored : null;

function applyToNative(next: ThemePreference) {
  // Native parts (keyboard, alerts, status bar) follow too. Not available on web.
  try {
    Appearance.setColorScheme?.(next ?? 'unspecified');
  } catch {
    // older platforms: our own colours still switch
  }
}
applyToNative(preference);

export function setThemePreference(next: ThemePreference) {
  preference = next;
  writeItem(THEME_KEY, next);
  applyToNative(next);
  listeners.forEach((l) => l());
}

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => preference,
    () => preference,
  );
}

export function useColorSchemeName(): ColorScheme {
  const system = useColorScheme();
  const picked = useThemePreference();
  return picked ?? (system === 'dark' ? 'dark' : 'light');
}

/** Current color palette: the theme picked in the menu, else the phone's light/dark setting. */
export function useColors(): Colors {
  return colors[useColorSchemeName()];
}
