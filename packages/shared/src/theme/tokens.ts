/**
 * Design tokens for HomeCare. Every screen and widget reads colors, spacing, radii and type
 * from here, so the look can be tuned in one place.
 */

const palette = {
  light: {
    // Brand: Trust Blue + Saffron Amber (docs/brand). Amber is a fill, never text on white.
    primary: '#1F4FA3',
    primaryPressed: '#183F84',
    onPrimary: '#FFFFFF',
    primarySoft: '#E6EEFA',

    /** Fixed brand blue for heroes and the logo tile; the same in light and dark mode. */
    brand: '#1F4FA3',
    onBrand: '#FFFFFF',
    navy: '#0F2A5A',
    accent: '#F5A623',
    onAccent: '#0F2A5A',
    accentSoft: '#FEF1D6',

    // Service accents. Sauda is a darker amber so it is readable as text and icons.
    sauda: '#A65E00',
    saudaSoft: '#FEF1D6',
    ustaad: '#6E4BD8',
    ustaadSoft: '#EEE9FC',

    // Light theme: Trust Blue on clean white.
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceAlt: '#EEF3FB',
    border: '#DCE4F0',
    borderStrong: '#C3CFE2',

    text: '#0F2A5A',
    textMuted: '#5B6B88',
    textSubtle: '#8A97AE',

    danger: '#D92D20',
    dangerSoft: '#FEE4E2',
    success: '#1E9E5A',
    successSoft: '#DDF5E8',
    overlay: 'rgba(15, 42, 90, 0.45)',
  },
  dark: {
    primary: '#6B9BF0',
    primaryPressed: '#5585DB',
    onPrimary: '#0B1426',
    primarySoft: '#16294D',

    brand: '#1F4FA3',
    onBrand: '#FFFFFF',
    navy: '#0F2A5A',
    accent: '#F5A623',
    onAccent: '#0F2A5A',
    accentSoft: '#3A2A0B',

    sauda: '#F5B847',
    saudaSoft: '#3A2A0B',
    ustaad: '#A58BF5',
    ustaadSoft: '#251C47',

    background: '#0B1426',
    surface: '#121E36',
    surfaceAlt: '#18264A',
    border: '#243556',
    borderStrong: '#34497A',

    text: '#EAF0FA',
    textMuted: '#9FB0CF',
    textSubtle: '#7486A8',

    danger: '#F97066',
    dangerSoft: '#3B1512',
    success: '#3DCB82',
    successSoft: '#0E2A1B',
    overlay: 'rgba(0, 0, 0, 0.6)',
  },
} as const;

export type ColorScheme = keyof typeof palette;
export type ColorToken = keyof (typeof palette)['light'];
export type Colors = Record<ColorToken, string>;

export const colors: Record<ColorScheme, Colors> = palette;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/**
 * Font families loaded in AppProviders (Plus Jakarta Sans for Latin, Noto Nastaliq Urdu for Urdu).
 * Each weight is its own family, so styles set fontFamily instead of fontWeight (Android ignores
 * fontWeight for custom fonts and falls back to the system font).
 */
export const fonts = {
  latin: {
    regular: 'PlusJakartaSans_400Regular',
    medium: 'PlusJakartaSans_500Medium',
    semibold: 'PlusJakartaSans_600SemiBold',
    bold: 'PlusJakartaSans_700Bold',
    extrabold: 'PlusJakartaSans_800ExtraBold',
  },
  urdu: {
    regular: 'NotoNastaliqUrdu_400Regular',
    // Only two Nastaliq weights are bundled (each is ~0.5 MB).
    medium: 'NotoNastaliqUrdu_400Regular',
    semibold: 'NotoNastaliqUrdu_700Bold',
    bold: 'NotoNastaliqUrdu_700Bold',
    extrabold: 'NotoNastaliqUrdu_700Bold',
  },
} as const;

export type FontWeightName = keyof (typeof fonts)['latin'];

export const typography = {
  display: { fontSize: 30, lineHeight: 38, fontFamily: fonts.latin.extrabold, letterSpacing: -0.4 },
  title: { fontSize: 24, lineHeight: 32, fontFamily: fonts.latin.bold, letterSpacing: -0.2 },
  heading: { fontSize: 18, lineHeight: 26, fontFamily: fonts.latin.bold },
  body: { fontSize: 16, lineHeight: 24, fontFamily: fonts.latin.regular },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontFamily: fonts.latin.semibold },
  label: { fontSize: 14, lineHeight: 20, fontFamily: fonts.latin.semibold },
  caption: { fontSize: 13, lineHeight: 18, fontFamily: fonts.latin.regular },
  small: { fontSize: 12, lineHeight: 16, fontFamily: fonts.latin.medium },
} as const;

/** Which weight each text style uses, so Urdu text can swap in the matching Nastaliq family. */
export const typographyWeight: Record<keyof typeof typography, FontWeightName> = {
  display: 'extrabold',
  title: 'bold',
  heading: 'bold',
  body: 'regular',
  bodyStrong: 'semibold',
  label: 'semibold',
  caption: 'regular',
  small: 'medium',
};

export type TypographyVariant = keyof typeof typography;

/** Urdu script needs more vertical room than Latin text at the same font size. */
export const URDU_LINE_HEIGHT_FACTOR = 1.9;

/** Comfortable touch target (Android guideline: 48dp). */
export const MIN_TOUCH = 48;
