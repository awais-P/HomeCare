import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useI18n, useRowDirection } from '@homecare/shared/i18n';
import { spacing } from '@homecare/shared/theme';
import { AppText, Card, IconCircle } from '@homecare/shared/ui';

/** Rider home: "3 orders nearby — see all" (opens the orders page). Hidden while offline. */
export function NearbySummary({ count, online, kind }: { count: number; online: boolean; kind: 'rider' | 'ustaad' }) {
  const { t } = useI18n();
  const row = useRowDirection();
  if (!online) return null;
  return (
    <Card onPress={() => router.push('/partner/orders')} style={[styles.summary, { flexDirection: row }]}>
      <IconCircle icon={kind === 'rider' ? 'bag-handle' : 'construct'} tint={kind === 'rider' ? 'saudaSoft' : 'ustaadSoft'} color={kind === 'rider' ? 'sauda' : 'ustaad'} size={40} />
      <View style={styles.flex}>
        <AppText variant="bodyStrong">{count ? t('riderHome.nearby', { count }) : t('riderHome.waiting')}</AppText>
        <AppText variant="caption" color="textMuted">
          {t('riderHome.seeAll')}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  summary: { alignItems: 'center', gap: spacing.md },
});
