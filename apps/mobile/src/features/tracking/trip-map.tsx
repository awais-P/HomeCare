import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, View } from 'react-native';

import { useI18n, useRowDirection } from '@homecare/shared/i18n';
import { AppMap, type LatLng } from '@homecare/shared/map';
import { radius, spacing, useColors } from '@homecare/shared/theme';
import { AppText } from '@homecare/shared/ui';

/** Straight-line distance in km. */
export function distanceKm(a: LatLng, b: LatLng) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** City traffic on a motorbike: about 20 km/h door to door, roads ~1.3× the straight line. */
export function etaMinutes(km: number) {
  return Math.max(1, Math.round(((km * 1.3) / 20) * 60));
}

/**
 * The big live map once someone accepts (like inDrive): their badge, your home pin, and a pill with
 * how far away they are (minutes when they are heading to you, otherwise km).
 */
export function TripMap({
  partner,
  home,
  headingToYou,
  title,
}: {
  partner: LatLng;
  home: LatLng;
  /** True when they are on the way to the customer (show an ETA). */
  headingToYou: boolean;
  title: string;
}) {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const km = distanceKm(partner, home);
  const eta = km < 0.15 ? t('trip.etaClose') : headingToYou ? t('trip.etaMin', { minutes: etaMinutes(km) }) : t('trip.away', { km: km.toFixed(1) });
  const mid = { latitude: (partner.latitude + home.latitude) / 2, longitude: (partner.longitude + home.longitude) / 2 };
  const zoom = km > 6 ? 12 : km > 3 ? 13 : km > 1 ? 14 : 15;

  return (
    <View style={[styles.wrap, { borderColor: colors.border }]}>
      <AppMap initialCenter={mid} initialZoom={zoom} marker={home} rider={partner} style={StyleSheet.absoluteFill} />
      <View style={[styles.pill, { flexDirection: row, backgroundColor: colors.surface, borderColor: colors.border }]} pointerEvents="none">
        <View style={[styles.live, { backgroundColor: colors.success }]} />
        <View>
          <AppText variant="label">{title}</AppText>
          <AppText variant="small" color="textMuted">
            {eta}
          </AppText>
        </View>
        <Ionicons name="navigate" size={16} color={colors.primary} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: 300, borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  pill: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  live: { width: 10, height: 10, borderRadius: 5 },
});
