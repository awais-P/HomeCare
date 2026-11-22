import '../lib/supabase';

import { NotoNastaliqUrdu_400Regular } from '@expo-google-fonts/noto-nastaliq-urdu/400Regular';
import { NotoNastaliqUrdu_700Bold } from '@expo-google-fonts/noto-nastaliq-urdu/700Bold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { I18nProvider, useI18n } from '../i18n';
import { spacing, useColors, useColorSchemeName } from '../theme';
import { Button, EmptyState, Screen } from '../ui';
import { AuthProvider, useAuth, type AuthGate } from './auth-provider';

void SplashScreen.preventAutoHideAsync();

/** Brand fonts (names match `fonts` in theme/tokens.ts). */
const FONT_FILES = {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  NotoNastaliqUrdu_400Regular,
  NotoNastaliqUrdu_700Bold,
};

/**
 * Everything the app wraps its root layout in: brand fonts, safe areas, keyboard, language, sign-in.
 * The splash screen stays up until the fonts are ready (if they fail, the system font is used).
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  if (!fontsLoaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <I18nProvider>
          <AuthProvider>{children}</AuthProvider>
        </I18nProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}

/** Hides the splash screen once we know whether the user is signed in. */
export function useHideSplashWhenReady(gate: AuthGate | 'loading') {
  useEffect(() => {
    if (gate !== 'loading') void SplashScreen.hideAsync();
  }, [gate]);
}

/** React Navigation theme built from our colours (light/dark). */
export function useNavigationTheme() {
  const colors = useColors();
  const scheme = useColorSchemeName();
  return useMemo(() => {
    const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.surface,
        text: colors.text,
        border: colors.border,
      },
    };
  }, [scheme, colors]);
}

/** Shown when the user is signed in but their profile can't be loaded (e.g. offline). */
export function ProfileErrorScreen() {
  const { t } = useI18n();
  const { retryProfile, signOut } = useAuth();
  return (
    <Screen scroll={false}>
      <EmptyState
        icon="cloud-offline-outline"
        title={t('errors.profileLoadTitle')}
        body={t('errors.profileLoadBody')}
        action={
          <View style={styles.actions}>
            <Button label={t('common.retry')} onPress={retryProfile} />
            <Button label={t('account.signOut')} variant="ghost" onPress={() => void signOut()} />
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm },
});
