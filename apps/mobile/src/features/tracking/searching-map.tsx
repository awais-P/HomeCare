import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useI18n, useRowDirection } from '@homecare/shared/i18n';
import { supabase } from '@homecare/shared/lib';
import { AppMap, useNearbyPartners, type AppMapHandle, type LatLng } from '@homecare/shared/map';
import { radius, spacing, useColors } from '@homecare/shared/theme';
import { AppText } from '@homecare/shared/ui';

/** Map height; the search circle is drawn at about 40% of the narrower side. */
const HEIGHT = 320;
const CIRCLE_PX = 128;

/** Zoom at which `km` spans CIRCLE_PX pixels at this latitude (Web Mercator, 512 px tiles). */
function zoomForRadius(km: number, latitude: number) {
  const metersPerPixelAtZoom0 = 78271.517 * Math.cos((latitude * Math.PI) / 180);
  return Math.log2((metersPerPixelAtZoom0 * CIRCLE_PX) / (km * 1000));
}

/**
 * While we look for a rider (like inDrive): your place in the middle of the map, a radar pulse,
 * the riders online around you, and the search reach — 3 km first, then 6 km, with the map
 * zooming out to match.
 */
export function SearchingMap({ home, createdAt }: { home: LatLng; createdAt: string }) {
  const { t } = useI18n();
  const colors = useColors();
  const row = useRowDirection();
  const mapRef = useRef<AppMapHandle>(null);
  const [pulse] = useState(() => new Animated.Value(0));
  const [km, setKm] = useState(3);
  const [seconds, setSeconds] = useState(() => Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000)));
  const nearby = useNearbyPartners(home, 'rider');

  // Radar pulse.
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  // Search reach from the server (3 km, then 6 km), checked every 10 s; the clock ticks each second.
  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data } = await supabase.rpc('order_search_km', { p_created_at: createdAt });
      if (active && typeof data === 'number') setKm(data);
    };
    void load();
    const reach = setInterval(() => void load(), 10_000);
    const clock = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      active = false;
      clearInterval(reach);
      clearInterval(clock);
    };
  }, [createdAt]);

  // Zoom out when the search widens.
  useEffect(() => {
    mapRef.current?.flyTo(home, zoomForRadius(km, home.latitude));
  }, [km, home]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.15, 1] });
  const opacity = pulse.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.55, 0.25, 0] });
  const elapsed = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  return (
    <View style={[styles.wrap, { borderColor: colors.border }]}>
      <AppMap
        ref={mapRef}
        initialCenter={home}
        initialZoom={zoomForRadius(3, home.latitude)}
        marker={home}
        nearby={nearby.partners}
        style={StyleSheet.absoluteFill}
      />
      {/* Search reach and the radar pulse, centred on the home pin */}
      <View style={styles.center} pointerEvents="none">
        <View style={[styles.ring, { borderColor: colors.primary, backgroundColor: `${colors.primary}14` }]} />
        <Animated.View style={[styles.ring, styles.pulse, { backgroundColor: colors.primary, opacity, transform: [{ scale }] }]} />
      </View>
      <View style={[styles.pill, { flexDirection: row, backgroundColor: colors.surface, borderColor: colors.border }]} pointerEvents="none">
        <View style={[styles.dot, { backgroundColor: colors.primary }]} />
        <View style={styles.flex}>
          <AppText variant="label">{t('search.within', { km })}</AppText>
          <AppText variant="small" color="textMuted">
            {t('search.riders', { count: nearby.partners.length })} · {elapsed}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  wrap: { height: HEIGHT, borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: CIRCLE_PX * 2, height: CIRCLE_PX * 2, borderRadius: CIRCLE_PX, borderWidth: 1.5 },
  pulse: { borderWidth: 0 },
  pill: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
