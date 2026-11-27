import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';

import { ChatButton, type ChatThread } from '@homecare/shared/chat';
import { useI18n, useRowDirection, type TranslationKey } from '@homecare/shared/i18n';
import { avatarUrl, supabase } from '@homecare/shared/lib';
import { radius, spacing, useColors } from '@homecare/shared/theme';
import { AppText, Avatar, Button, Card } from '@homecare/shared/ui';

type Assigned = {
  name: string | null;
  phone: string | null;
  avatar_path: string | null;
  vehicle_type: string | null;
  vehicle_number: string | null;
  rating_avg: number | null;
  rating_count: number;
  completed: number;
  member_since: string;
};

const VEHICLE_KEY: Record<string, TranslationKey> = {
  motorcycle: 'trip.vehicle.motorcycle',
  bicycle: 'trip.vehicle.bicycle',
  car: 'trip.vehicle.car',
  rickshaw: 'trip.vehicle.rickshaw',
};

/**
 * The person coming to you, once they accept (like inDrive): photo/initials, name, rating,
 * completed jobs, vehicle and plate, "CNIC verified", and big Call / Chat buttons.
 */
export function PartnerCard({
  thread,
  role,
  refreshKey,
  onChat,
}: {
  thread: ChatThread;
  role: 'rider' | 'ustaad';
  /** Changes when the order/booking changes, so the card reloads (e.g. a new rider). */
  refreshKey: string;
  onChat: () => void;
}) {
  const { t, language } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const [partner, setPartner] = useState<Assigned | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.rpc('assigned_partner', { p_kind: thread.kind, p_id: thread.id }).then(({ data }) => {
      if (active) setPartner(data?.[0] ?? null);
    });
    return () => {
      active = false;
    };
  }, [thread.kind, thread.id, refreshKey]);

  if (!partner) return null;

  const rated = partner.rating_count > 0 && partner.rating_avg != null;
  const since = new Date(partner.member_since).toLocaleDateString(language === 'ur' ? 'ur-PK' : 'en-PK', { month: 'short', year: 'numeric' });
  const vehicle = partner.vehicle_type ? t(VEHICLE_KEY[partner.vehicle_type] ?? 'trip.vehicle.motorcycle') : null;

  return (
    <Card style={styles.card}>
      <View style={[styles.top, { flexDirection: row }]}>
        <Avatar name={partner.name} uri={avatarUrl(partner.avatar_path)} size={60} />
        <View style={styles.flex}>
          <AppText variant="caption" color="textMuted">
            {t(role === 'rider' ? 'order.detail.rider' : 'ujob.detail.ustaad')}
          </AppText>
          <AppText variant="heading" numberOfLines={1}>
            {partner.name ?? ''}
          </AppText>
          <View style={[styles.meta, { flexDirection: row }]}>
            <Ionicons name="star" size={14} color={colors.accent} />
            <AppText variant="small" color="text">
              {rated ? t('trip.rating', { rating: Number(partner.rating_avg).toFixed(1), count: partner.rating_count }) : t('trip.newPartner')}
            </AppText>
            <AppText variant="small" color="textSubtle">
              ·
            </AppText>
            <AppText variant="small" color="textMuted">
              {t(role === 'rider' ? 'trip.deliveries' : 'trip.jobs', { count: partner.completed })}
            </AppText>
          </View>
          <View style={[styles.meta, { flexDirection: row }]}>
            <Ionicons name="shield-checkmark" size={14} color={colors.success} />
            <AppText variant="small" color="success">
              {t('safety.verified')}
            </AppText>
          </View>
        </View>
      </View>

      {vehicle || partner.vehicle_number ? (
        <View style={[styles.vehicle, { flexDirection: row, backgroundColor: colors.surfaceAlt }]}>
          <Ionicons name={partner.vehicle_type === 'car' ? 'car' : 'bicycle'} size={18} color={colors.textMuted} />
          <AppText variant="label" style={styles.flex}>
            {vehicle}
          </AppText>
          {partner.vehicle_number ? (
            <View style={[styles.plate, { borderColor: colors.borderStrong, backgroundColor: colors.surface }]}>
              <AppText variant="label">{partner.vehicle_number.toUpperCase()}</AppText>
            </View>
          ) : null}
        </View>
      ) : null}

      <AppText variant="small" color="textSubtle">
        {t('trip.since', { date: since })}
      </AppText>

      <View style={[styles.actions, { flexDirection: row }]}>
        {partner.phone ? (
          <Button
            style={styles.flex}
            label={t('order.detail.call')}
            icon="call"
            size="md"
            onPress={() => void Linking.openURL(`tel:${partner.phone}`)}
          />
        ) : null}
        <ChatButton style={styles.flex} thread={thread} onPress={onChat} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { gap: spacing.md },
  top: { alignItems: 'center', gap: spacing.md },
  meta: { alignItems: 'center', gap: spacing.xs },
  vehicle: { alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md },
  plate: { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm, borderWidth: 1 },
  actions: { gap: spacing.sm },
});
