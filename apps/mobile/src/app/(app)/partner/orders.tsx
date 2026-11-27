import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useI18n, useRowDirection } from '@homecare/shared/i18n';
import type { Order } from '@homecare/shared/lib';
import { CATEGORY_ICON, CATEGORY_KEY, formatRupees, STATUS_KEY } from '@homecare/shared/orders';
import { spacing, useColors } from '@homecare/shared/theme';
import { AppText, Badge, BackHeader, Card, IconCircle, Screen } from '@homecare/shared/ui';

import { myPastOrders } from '@/features/partner/jobs';
import { JobsPanel } from '@/features/partner/jobs-panel';
import { usePartner } from '@/features/partner/partner-provider';

/**
 * The rider's orders page: the order in progress, the offer on screen, every open order nearby
 * (first to accept gets it) and past deliveries.
 */
export default function RiderOrdersScreen() {
  const { t } = useI18n();
  const colors = useColors();
  const { partner } = usePartner();
  const [past, setPast] = useState<Order[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!partner || partner.role !== 'rider') return;
      let active = true;
      myPastOrders(partner.id)
        .then((rows) => {
          if (active) setPast(rows);
        })
        .catch(() => {
          if (active) setPast([]);
        });
      return () => {
        active = false;
      };
    }, [partner]),
  );

  if (!partner) {
    return (
      <Screen header={<BackHeader title={t('riderOrders.title')} />} scroll={false}>
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      </Screen>
    );
  }

  return (
    <Screen header={<BackHeader title={t('riderOrders.title')} />}>
      <View style={styles.content}>
        <JobsPanel partner={partner} online={partner.is_online} />

        {partner.role === 'rider' ? (
          <View style={styles.section}>
            <AppText variant="heading">{t('riderOrders.past')}</AppText>
            {past === null ? <ActivityIndicator color={colors.primary} /> : null}
            {past?.length === 0 ? (
              <AppText variant="caption" color="textMuted">
                {t('riderOrders.empty')}
              </AppText>
            ) : null}
            {past?.map((order) => (
              <PastOrder key={order.id} order={order} />
            ))}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

function PastOrder({ order }: { order: Order }) {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const earned = order.status === 'delivered' && order.delivery_fee != null ? order.delivery_fee : null;
  return (
    <Card
      onPress={() => router.push({ pathname: '/partner/delivery/[id]', params: { id: order.id } })}
      style={[styles.item, { flexDirection: row }]}>
      <IconCircle icon={CATEGORY_ICON[order.category]} tint="saudaSoft" color="sauda" size={40} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {t(CATEGORY_KEY[order.category])} · {order.code}
        </AppText>
        <AppText variant="small" color="textMuted">
          {new Date(order.created_at).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' })}
        </AppText>
      </View>
      <View style={styles.right}>
        <Badge label={t(STATUS_KEY[order.status])} tone={order.status === 'delivered' ? 'primary' : 'danger'} />
        {earned != null ? (
          <AppText variant="label" color="success">
            {t('common.rupees', { amount: formatRupees(earned) })}
          </AppText>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loading: { marginTop: spacing.xxxl },
  content: { gap: spacing.xl },
  section: { gap: spacing.md },
  item: { alignItems: 'center', gap: spacing.md },
  right: { alignItems: 'flex-end', gap: spacing.xs },
});
