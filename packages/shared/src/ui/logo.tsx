import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { colors as palette, fonts, spacing, useColors } from '../theme';

const BLUE = palette.light.brand;
const AMBER = palette.light.accent;

/**
 * The HomeCare "Doorstep H": two posts under one roof with a rising amber crossbar
 * (docs/brand/LOGO_BRIEF.md). Drawn on a 64×64 grid.
 */
export function LogoMark({ size = 48, color = BLUE, accent = AMBER }: { size?: number; color?: string; accent?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <Path fill={color} d="M5 28 32 6l27 22v6L32 12 5 34z" />
      <Rect fill={color} x={13} y={31} width={13} height={26} rx={2} />
      <Rect fill={color} x={38} y={31} width={13} height={26} rx={2} />
      <Path fill={accent} d="M26 51v-9l12-10v9z" />
    </Svg>
  );
}

/** The app icon: white mark on a Trust Blue rounded square (22% corner radius). */
export function LogoTile({ size = 64 }: { size?: number }) {
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size * 0.22, backgroundColor: BLUE }]}>
      <LogoMark size={Math.round(size * 0.66)} color="#FFFFFF" />
    </View>
  );
}

/** "Home" + amber "Care". `onBrand` is the reversed version for blue backgrounds. */
export function Wordmark({ size = 28, onBrand = false }: { size?: number; onBrand?: boolean }) {
  const colors = useColors();
  return (
    <Text
      accessibilityRole="header"
      style={{ fontFamily: fonts.latin.extrabold, fontSize: size, lineHeight: Math.round(size * 1.2), letterSpacing: -0.02 * size }}>
      <Text style={{ color: onBrand ? '#FFFFFF' : colors.primary }}>Home</Text>
      <Text style={{ color: onBrand ? AMBER : colors.sauda }}>Care</Text>
    </Text>
  );
}

/**
 * Symbol + wordmark lockup. On a blue background pass `onBrand` (white mark, amber crossbar,
 * white/amber wordmark) — the version chosen for the app.
 */
export function BrandMark({
  size = 64,
  showName = true,
  onBrand = false,
  layout = 'stacked',
}: {
  size?: number;
  showName?: boolean;
  onBrand?: boolean;
  layout?: 'stacked' | 'row';
}) {
  return (
    <View style={[styles.brand, layout === 'row' && styles.row]}>
      {onBrand ? <LogoMark size={size} color="#FFFFFF" /> : <LogoTile size={size} />}
      {showName ? <Wordmark size={layout === 'row' ? size * 0.5 : size * 0.45} onBrand={onBrand} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
  brand: { alignItems: 'center', gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
});
