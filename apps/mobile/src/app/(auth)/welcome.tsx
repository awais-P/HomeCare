import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { errorMessageKey, TermsNotice, useAuth } from '@homecare/shared/auth';
import { useI18n, useRowDirection } from '@homecare/shared/i18n';
import type { TranslationKey } from '@homecare/shared/i18n';
import { radius, spacing, useColors } from '@homecare/shared/theme';
import { AppText, BrandMark, Button, IconCircle, InlineMessage, LanguageToggle } from '@homecare/shared/ui';

const TRUST_POINTS: TranslationKey[] = ['home.trust.verified', 'home.trust.prices', 'home.trust.cash'];

/**
 * First screen: the reversed logo on Trust Blue, the two services on a white sheet, and one action.
 * Sign in like inDrive: phone number, Google or email (Google and email accounts add a phone next).
 * Riders and ustaads use the same app — they sign in here and switch to partner mode.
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
      <SafeAreaView edges={['top']}>
        <View style={[styles.topRow, { flexDirection: row }]}>
          <LanguageToggle onBrand />
        </View>
        <View style={styles.hero}>
          <BrandMark size={84} onBrand />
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
      </SafeAreaView>

      <View style={[styles.sheet, { backgroundColor: colors.background }]}>
        <ScrollView contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
          <ServiceRow icon="bag-handle" tone="sauda" title={t('services.sauda.title')} body={t('services.sauda.body')} />
          <ServiceRow icon="construct" tone="ustaad" title={t('services.ustaad.title')} body={t('services.ustaad.body')} />

          <View style={styles.trust}>
            {TRUST_POINTS.map((key) => (
              <View key={key} style={[styles.trustRow, { flexDirection: row }]}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <AppText variant="caption" color="textMuted" style={styles.flex}>
                  {t(key)}
                </AppText>
              </View>
            ))}
            <View style={[styles.trustRow, { flexDirection: row }]}>
              <Ionicons name="bicycle" size={18} color={colors.primary} />
              <AppText variant="caption" color="textMuted" style={styles.flex}>
                {t('welcome.partnerHint')}
              </AppText>
            </View>
          </View>
        </ScrollView>

        <SafeAreaView edges={['bottom']} style={styles.footer}>
          {error ? <InlineMessage tone="error" message={t(error)} /> : null}
          <Button label={t('welcome.cta')} icon="call-outline" onPress={() => router.push('/phone')} />
          <View style={[styles.altRow, { flexDirection: row }]}>
            <Button
              label="Google"
              accessibilityHint={t('signin.google')}
              icon="logo-google"
              variant="outline"
              size="md"
              loading={googleBusy}
              onPress={() => void google()}
              style={styles.flex}
            />
            <Button
              label={t('email.label')}
              accessibilityHint={t('signin.email')}
              icon="mail-outline"
              variant="outline"
              size="md"
              onPress={() => router.push('/email')}
              style={styles.flex}
            />
          </View>
          <TermsNotice />
        </SafeAreaView>
      </View>
    </View>
  );
}

function ServiceRow({
  icon,
  tone,
  title,
  body,
}: {
  icon: 'bag-handle' | 'construct';
  tone: 'sauda' | 'ustaad';
  title: string;
  body: string;
}) {
  const colors = useColors();
  const row = useRowDirection();
  return (
    <View style={[styles.serviceRow, { flexDirection: row, backgroundColor: colors.surface, borderColor: colors.border }]}>
      <IconCircle icon={icon} tint={`${tone}Soft`} color={tone} size={52} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color="textMuted">
          {body}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topRow: { justifyContent: 'flex-end', paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  hero: { alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.xxl },
  areaChip: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  sheet: { flex: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -spacing.sm },
  sheetContent: { gap: spacing.md, paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.lg },
  serviceRow: { alignItems: 'center', gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, borderWidth: 1 },
  trust: { gap: spacing.sm, paddingTop: spacing.md },
  trustRow: { alignItems: 'center', gap: spacing.sm },
  altRow: { gap: spacing.md },
  footer: { gap: spacing.md, paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.lg },
});
