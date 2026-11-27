import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '@homecare/shared/auth';
import { useI18n, useRowDirection } from '@homecare/shared/i18n';
import { supabase, type Partner } from '@homecare/shared/lib';
import { AppMap } from '@homecare/shared/map';
import { radius, spacing, useColors } from '@homecare/shared/theme';
import {
  AppText,
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
  IconCircle,
  InlineMessage,
  LogoTile,
  Screen,
} from '@homecare/shared/ui';

import { MenuButton } from '@/features/menu/side-menu';
import { switchToCustomerMode } from '@/features/mode/switch-mode';
import { useOnlineStatus } from '@/features/partner/online';
import { usePartner } from '@/features/partner/partner-provider';
import { JobsPanel } from '@/features/partner/jobs-panel';
import { ROLE_ICON, ROLE_KEY } from '@/features/partner/labels';

/**
 * The partner's home. What it shows depends on the application:
 *   none / draft → how to apply · pending → under review · rejected → reason + fix
 *   approved → online dashboard · suspended → dashboard, locked offline
 */
export default function PartnerHomeScreen() {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const { partner, status, reload } = usePartner();

  const header = (
    <View style={[styles.header, { flexDirection: row }]}>
      <MenuButton />
      <View style={[styles.flex, styles.brandRow, { flexDirection: row }]}>
        <LogoTile size={32} />
        <AppText variant="heading">{t('mode.partnerTitle')}</AppText>
      </View>
      <IconButton
        icon="swap-horizontal"
        accessibilityLabel={t('mode.toCustomer')}
        onPress={() => void switchToCustomerMode(partner?.is_online ?? false)}
      />
    </View>
  );

  if (status === 'loading') {
    return (
      <Screen header={header} scroll={false}>
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      </Screen>
    );
  }
  if (status === 'error') {
    return (
      <Screen header={header} scroll={false}>
        <EmptyState
          icon="cloud-offline-outline"
          title={t('errors.profileLoadTitle')}
          body={t('errors.profileLoadBody')}
          action={<Button label={t('common.retry')} onPress={reload} />}
        />
      </Screen>
    );
  }

  // Approved (or suspended): the map-first rider home, like inDrive's driver mode.
  if (partner && (partner.status === 'approved' || partner.status === 'suspended')) return <Dashboard partner={partner} />;

  let content;
  if (!partner || partner.status === 'draft') content = <ApplyIntro started={Boolean(partner)} />;
  else if (partner.status === 'pending') content = <PendingCard partner={partner} onRefresh={reload} />;
  else content = <RejectedCard partner={partner} />;

  return <Screen header={header}>{content}</Screen>;
}

function ApplyIntro({ started }: { started: boolean }) {
  const { t } = useI18n();
  const row = useRowDirection();
  const steps = [
    ['briefcase-outline', 'partner.intro.step1'],
    ['id-card-outline', 'partner.intro.step2'],
    ['time-outline', 'partner.intro.step3'],
  ] as const;
  return (
    <View style={styles.section}>
      <IconCircle icon="ribbon-outline" size={64} />
      <AppText variant="title">{t('partner.intro.title')}</AppText>
      <AppText color="textMuted">{t('partner.intro.body')}</AppText>
      <Card style={styles.steps}>
        {steps.map(([icon, key], i) => (
          <View key={key} style={[styles.step, { flexDirection: row }]}>
            <IconCircle icon={icon} size={36} />
            <AppText variant="bodyStrong" style={styles.flex}>
              {`${i + 1}. ${t(key)}`}
            </AppText>
          </View>
        ))}
      </Card>
      <Button
        label={t(started ? 'partner.intro.continue' : 'partner.intro.start')}
        icon="arrow-forward"
        onPress={() => router.push('/partner/apply')}
      />
    </View>
  );
}

function PendingCard({ partner, onRefresh }: { partner: Partner; onRefresh: () => void }) {
  const { t, language } = useI18n();
  const submitted = partner.submitted_at
    ? new Date(partner.submitted_at).toLocaleDateString(language === 'ur' ? 'ur-PK' : 'en-PK', { day: 'numeric', month: 'short' })
    : null;
  return (
    <EmptyState
      icon="hourglass-outline"
      title={t('partner.status.pendingTitle')}
      body={[t('partner.status.pendingBody'), submitted ? t('partner.status.submittedOn', { date: submitted }) : null]
        .filter(Boolean)
        .join('\n\n')}
      action={<Button label={t('partner.status.refresh')} variant="outline" icon="refresh" onPress={onRefresh} />}
    />
  );
}

function RejectedCard({ partner }: { partner: Partner }) {
  const { t } = useI18n();
  return (
    <View style={styles.section}>
      <IconCircle icon="alert-circle-outline" tint="dangerSoft" color="danger" size={64} />
      <AppText variant="title">{t('partner.status.rejectedTitle')}</AppText>
      {partner.status_reason ? (
        <InlineMessage tone="error" message={t('partner.status.rejectedReason', { reason: partner.status_reason })} />
      ) : null}
      <Button label={t('partner.status.fix')} icon="create-outline" onPress={() => router.push('/partner/apply')} />
    </View>
  );
}

function Dashboard({ partner }: { partner: Partner }) {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const { online, busy, error, goOnline, goOffline } = useOnlineStatus();
  const [zones, setZones] = useState<GeoJSON.FeatureCollection | null>(null);
  const suspended = partner.status === 'suspended';

  useEffect(() => {
    let active = true;
    supabase.rpc('service_zones_geojson').then(({ data }) => {
      if (active && data) setZones(data as unknown as GeoJSON.FeatureCollection);
    });
    return () => {
      active = false;
    };
  }, []);

  const center =
    partner.last_latitude != null && partner.last_longitude != null
      ? { latitude: partner.last_latitude, longitude: partner.last_longitude }
      : { latitude: 33.676, longitude: 73.015 };

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <AppMap initialCenter={center} initialZoom={13} zones={zones} showUserLocation={online} style={StyleSheet.absoluteFill} />

      {/* Top: menu and the online switch */}
      <View style={[styles.topBar, { paddingTop: insets.top + spacing.sm, flexDirection: row }]} pointerEvents="box-none">
        <MenuButton floating />
        <View style={styles.flex} pointerEvents="none" />
        <OnlineSwitch online={online} busy={busy} disabled={suspended && !online} onToggle={() => void (online ? goOffline() : goOnline())} />
        <View style={styles.flex} pointerEvents="none" />
        <View style={styles.topSpacer} />
      </View>

      {/* Bottom: who you are, the order in progress / offer / nearby summary */}
      <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg, backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[styles.identity, { flexDirection: row }]}>
          <IconCircle icon={ROLE_ICON[partner.role]} size={40} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {profile?.full_name ?? ''}
            </AppText>
            <AppText variant="small" color={online ? 'success' : 'textMuted'}>
              {t(online ? 'riderHome.onlineHint' : 'riderHome.offlineHint')}
            </AppText>
          </View>
          <Badge label={t('partner.home.verified', { role: t(ROLE_KEY[partner.role]) })} />
        </View>
        {suspended ? (
          <InlineMessage
            tone="error"
            message={[t('partner.status.suspendedTitle'), partner.status_reason, t('partner.status.suspendedBody')].filter(Boolean).join(' · ')}
          />
        ) : null}
        {error ? <InlineMessage tone="error" message={t(error)} /> : null}
        <JobsPanel partner={partner} online={online} compact />
      </View>
    </View>
  );
}

/** The online / offline switch in the top bar: green pill when online. */
function OnlineSwitch({ online, busy, disabled, onToggle }: { online: boolean; busy: boolean; disabled: boolean; onToggle: () => void }) {
  const { t } = useI18n();
  const colors = useColors();
  return (
    <Pressable
      onPress={onToggle}
      disabled={busy || disabled}
      accessibilityRole="switch"
      accessibilityState={{ checked: online, busy, disabled }}
      accessibilityLabel={t(online ? 'riderHome.online' : 'riderHome.offline')}
      style={[
        styles.switch,
        { backgroundColor: online ? colors.success : colors.surface, borderColor: online ? colors.success : colors.border, opacity: disabled ? 0.5 : 1 },
      ]}>
      {online ? null : <View style={[styles.knob, { backgroundColor: colors.textSubtle }]} />}
      {busy ? (
        <ActivityIndicator size="small" color={online ? colors.onPrimary : colors.primary} />
      ) : (
        <AppText variant="label" color={online ? 'onPrimary' : 'text'}>
          {t(online ? 'riderHome.online' : 'riderHome.offline')}
        </AppText>
      )}
      {online ? <View style={[styles.knob, { backgroundColor: colors.onPrimary }]} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.sm },
  brandRow: { alignItems: 'center', gap: spacing.sm },
  loading: { marginTop: spacing.xxxl },
  section: { gap: spacing.lg },
  steps: { gap: spacing.md },
  step: { alignItems: 'center', gap: spacing.md },
  identity: { alignItems: 'center', gap: spacing.md },
  topBar: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center', paddingHorizontal: spacing.lg },
  topSpacer: { width: 48 },
  switch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minWidth: 132,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    minHeight: 48,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  knob: { width: 20, height: 20, borderRadius: 10 },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    maxHeight: '70%',
  },
});
