import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { errorMessageKey, TermsNotice, useAuth } from '@homecare/shared/auth';
import { useI18n, useRowDirection, type TranslationKey } from '@homecare/shared/i18n';
import { radius, spacing, useColors } from '@homecare/shared/theme';
import { AppText, BrandMark, Button, InlineMessage, LanguageToggle } from '@homecare/shared/ui';

/**
 * First screen: all Trust Blue, the logo, one line about HomeCare and the sign-in buttons
 * (phone, Google, email). Riders and ustaads use the same app and switch to rider mode later.
 */
export default function WelcomeScreen() {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const { signInWithGoogle } = useAuth();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<TranslationKey | null>(null);

  const google = async () => {
    setError(null);
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
    } catch (e) {
      setError(errorMessageKey(e));
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.brand }]}>
      <StatusBar style="light" />
      <SafeAreaView style={styles.flex} edges={['top', 'bottom']}>
        <View style={[styles.topRow, { flexDirection: row }]}>
          <LanguageToggle onBrand />
        </View>

        <View style={styles.hero}>
          <BrandMark size={96} onBrand />
          <AppText variant="title" color="onBrand" align="center">
            {t('welcome.tagline')}
          </AppText>
          <View style={[styles.areaChip, { flexDirection: row }]}>
            <Ionicons name="location" size={14} color={colors.accent} />
            <AppText variant="small" color="onBrand">
              {t('welcome.area')}
            </AppText>
          </View>
        </View>

        <View style={styles.actions}>
          {error ? <InlineMessage tone="error" message={t(error)} /> : null}
          <Button label={t('welcome.cta')} icon="call" variant="onBrand" onPress={() => router.push('/phone')} />
          <Button
            label={t('signin.google')}
            icon="logo-google"
            variant="onBrandOutline"
            loading={googleBusy}
            onPress={() => void google()}
          />
          <Button label={t('signin.email')} icon="mail-outline" variant="onBrandOutline" onPress={() => router.push('/email')} />
          <TermsNotice onBrand />
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topRow: { justifyContent: 'flex-end', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, paddingHorizontal: spacing.xl },
  areaChip: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  actions: { gap: spacing.md, paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
});
