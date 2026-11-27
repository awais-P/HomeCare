import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { formatE164ForDisplay, useAuth } from '@homecare/shared/auth';
import { useI18n, useRowDirection } from '@homecare/shared/i18n';
import type { AppLanguage } from '@homecare/shared/lib';
import { radius, spacing, useColors } from '@homecare/shared/theme';
import { AppText, Avatar, BackHeader, Card, Divider, ListItem, Screen, SegmentedControl } from '@homecare/shared/ui';

import { ROLE_KEY } from '@/features/partner/labels';
import { switchToCustomerMode } from '@/features/mode/switch-mode';
import {
  backgroundPermission,
  openAppSettings,
  requestBackgroundPermission,
  type BackgroundPermission,
} from '@/features/partner/background-location';
import { usePartner } from '@/features/partner/partner-provider';

export default function PartnerAccountScreen() {
  const { t, language, setLanguage } = useI18n();
  const { profile, updateProfile, signOut } = useAuth();
  const { partner } = usePartner();
  const [background, setBackground] = useState<BackgroundPermission | null>(null);
  useEffect(() => {
    void backgroundPermission().then(setBackground);
  }, []);
  const colors = useColors();
  const row = useRowDirection();

  const changeLanguage = (next: AppLanguage) => {
    setLanguage(next);
    updateProfile({ language: next }).catch(() => {});
  };

  const confirmSignOut = () =>
    Alert.alert(t('account.signOutConfirmTitle'), t('account.signOutConfirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('account.signOut'), style: 'destructive', onPress: () => void signOut() },
    ]);

  return (
    <Screen header={<BackHeader title={t('mode.partnerTitle')} />}>
      <View style={styles.content}>
        <Card style={[styles.profileCard, { flexDirection: row }]}>
          <Avatar name={profile?.full_name} />
          <View style={styles.flex}>
            <AppText variant="heading" numberOfLines={1}>
              {profile?.full_name ?? ''}
            </AppText>
            {profile?.phone ? (
              <AppText variant="caption" color="textMuted">
                {'⁦' + formatE164ForDisplay(profile.phone) + '⁩'}
              </AppText>
            ) : null}
            {partner ? (
              <AppText variant="caption" color="primary">
                {t(ROLE_KEY[partner.role])}
              </AppText>
            ) : null}
          </View>
        </Card>

        <View style={[styles.group, { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }]}>
          <ListItem
            icon="swap-horizontal-outline"
            title={t('mode.toCustomer')}
            subtitle={t('mode.toCustomerHint')}
            onPress={() => void switchToCustomerMode(partner?.is_online ?? false)}
          />
        </View>

        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ListItem icon="person-outline" title={t('account.editProfile')} onPress={() => router.push('/edit-profile')} />
          <Divider inset={spacing.lg} />
          <ListItem icon="receipt-outline" title={t('riderOrders.title')} onPress={() => router.push('/partner/orders')} />
          <Divider inset={spacing.lg} />
          {/* Optional: keep sharing location while the phone is locked (Android asks in Settings). */}
          <ListItem
            icon="lock-closed-outline"
            title={t('bgLocation.settingItem')}
            value={background === 'granted' ? t('bgLocation.settingOn') : t('bgLocation.settingOff')}
            onPress={() => void (background === 'denied' ? openAppSettings() : requestBackgroundPermission().then(setBackground))}
          />
          <Divider inset={spacing.lg} />
          <ListItem icon="help-circle-outline" title={t('account.help')} value={t('common.comingSoon')} disabled />
        </View>

        <View style={styles.languageBlock}>
          <AppText variant="label" color="textMuted">
            {t('account.language')}
          </AppText>
          <SegmentedControl<AppLanguage>
            accessibilityLabel={t('account.language')}
            value={language}
            onChange={changeLanguage}
            options={[
              { value: 'en', label: t('lang.en') },
              { value: 'ur', label: t('lang.ur') },
            ]}
          />
        </View>

        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ListItem
            icon="document-text-outline"
            title={t('legal.terms')}
            onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'terms' } })}
          />
          <Divider inset={spacing.lg} />
          <ListItem
            icon="shield-checkmark-outline"
            title={t('legal.privacy')}
            onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'privacy' } })}
          />
          <Divider inset={spacing.lg} />
          <ListItem icon="trash-outline" title={t('account.deleteAccount')} destructive onPress={() => router.push('/delete-account')} />
        </View>

        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ListItem icon="log-out-outline" title={t('account.signOut')} destructive showChevron={false} onPress={confirmSignOut} />
        </View>

        <AppText variant="small" color="textSubtle" align="center">
          {t('account.version', { version: Constants.expoConfig?.version ?? '—' })}
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { gap: spacing.lg },
  profileCard: { alignItems: 'center', gap: spacing.lg },
  group: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  languageBlock: { gap: spacing.xs + 2 },
});
