import { StyleSheet, View } from 'react-native';

import { useI18n, useRowDirection, type TranslationKey } from '@homecare/shared/i18n';
import { AppMap, type LatLng, type NearbyState } from '@homecare/shared/map';
import { radius, spacing, useColors, type ColorToken } from '@homecare/shared/theme';
import { AppText } from '@homecare/shared/ui';

/** "3 riders online near you" / "No riders online…", with a coloured dot, from useNearbyPartners. */
export function availabilityText(state: NearbyState, kind: 'rider' | 'ustaad'): { key: TranslationKey; count: number; tone: ColorToken } {
  const count = state.partners.length;
  const base = kind === 'rider' ? 'riders' : 'ustaads';
  if (state.loading) return { key: 'nearby.checking', count, tone: 'textSubtle' };
  if (count === 0) return { key: `nearby.${base}None`, count, tone: 'danger' };
  if (state.freeCount === 0) return { key: `nearby.${base}Busy`, count, tone: 'sauda' };
  return { key: count === 1 ? `nearby.${base}One` : `nearby.${base}`, count, tone: 'success' };
}

export function AvailabilityLine({ state, kind }: { state: NearbyState; kind: 'rider' | 'ustaad' }) {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const { key, count, tone } = availabilityText(state, kind);
  return (
    <View style={[styles.line, { flexDirection: row }]} accessibilityLiveRegion="polite">
      <View style={[styles.dot, { backgroundColor: colors[tone] }]} />
      <AppText variant="caption" color={tone === 'danger' ? 'danger' : 'textMuted'} style={styles.flex}>
        {t(key, { count })}
      </AppText>
    </View>
  );
}

/**
 * Small map of the delivery address with the riders (or ustaads) online around it, so the customer
 * knows before ordering whether someone can come.
 */
export function AvailabilityCard({ center, state, kind }: { center: LatLng; state: NearbyState; kind: 'rider' | 'ustaad' }) {
  const colors = useColors();
  return (
    <View style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <View style={styles.map} pointerEvents="none">
        <AppMap key={`${center.latitude},${center.longitude}`} initialCenter={center} initialZoom={14} marker={center} nearby={state.partners} style={StyleSheet.absoluteFill} />
      </View>
      <View style={styles.footer}>
        <AvailabilityLine state={state} kind={kind} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  map: { height: 170 },
  footer: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  line: { alignItems: 'center', gap: spacing.sm },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
