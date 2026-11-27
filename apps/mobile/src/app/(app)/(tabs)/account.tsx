import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Avatar, Card, Divider, ListItem, Screen, SegmentedControl, ToggleRow } from '@homecare/shared/ui';
import { formatE164ForDisplay, useAuth } from '@homecare/shared/auth';
import { useI18n, useRowDirection } from '@homecare/shared/i18n';
import type { AppLanguage } from '@homecare/shared/lib';
import { radius, spacing, useColors } from '@homecare/shared/theme';

import { MenuButton } from '@/features/menu/side-menu';
import { switchToPartnerMode } from '@/features/mode/switch-mode';

export default function AccountScreen() {
  const { t, language, setLanguage } = useI18n();
  const { profile, updateProfile, signOut } = useAuth();
  const colors = useColors();
  const row = useRowDirection();

  const changeLanguage = (next: AppLanguage) => {
    setLanguage(next);
    // Saved to the profile so it follows the user to a new phone. Not critical if it fails.
    updateProfile({ language: next }).catch(() => {});
  };

  const confirmSignOut = () =>
    Alert.alert(t('account.signOutConfirmTitle'), t('account.signOutConfirmBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('account.signOut'), style: 'destructive', onPress: () => void signOut() },
    ]);

  return (
    <Screen edges={['top']}>
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <MenuButton />
          <AppText variant="title">{t('menu.settings')}</AppText>
        </View>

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
            {profile?.email ? (
              <AppText variant="caption" color="textMuted" numberOfLines={1}>
                {profile.email}
              </AppText>
            ) : null}
          </View>
        </Card>

        <View style={[styles.group, { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }]}>
          <ListItem icon="briefcase-outline" title={t('mode.toPartner')} subtitle={t('mode.toPartnerHint')} onPress={switchToPartnerMode} />
        </View>

        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ListItem icon="person-outline" title={t('account.editProfile')} onPress={() => router.push('/edit-profile')} />
          <Divider inset={spacing.lg} />
          <ListItem icon="location-outline" title={t('account.addresses')} onPress={() => router.push('/addresses')} />
          <Divider inset={spacing.lg} />
          <ListItem
            icon="mic-outline"
            title={t('assistant.accountItem')}
            value={profile?.assistant_name ?? undefined}
            onPress={() => router.push({ pathname: '/assistant', params: { rename: '1' } })}
          />
          <Divider inset={spacing.lg} />
          <ListItem icon="help-circle-outline" title={t('account.help')} value={t('common.comingSoon')} disabled />
        </View>

        <View style={[styles.group, styles.togglePad, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ToggleRow
            label={t('safety.preferFemale')}
            hint={t('safety.preferFemaleHint')}
            value={profile?.prefer_female_partner ?? false}
            onValueChange={(value) => void updateProfile({ prefer_female_partner: value }).catch(() => {})}
          />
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  flex: { flex: 1 },
  content: { gap: spacing.lg },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  group: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  togglePad: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  languageBlock: { gap: spacing.xs + 2 },
});
