import { useColorScheme, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Pack It Up design system — flat cards in sunset tones, no gradients.
 *
 *   primary   (sunset orange) — anything interactive, current state
 *   secondary (coral)         — "needs attention" (last-minute items, reminders)
 *   accent    (golden hour)   — completion and success only
 *
 * Each color has a fill (solid backgrounds), an ink (text and icons on the
 * page background, contrast-checked) and a soft tint (selected / highlighted
 * backgrounds). Cards sit on the page with a soft shadow by day and a hairline
 * border at night.
 */

const dark = {
  scheme: 'dark' as 'dark' | 'light',
  bg: '#17121C',
  surface: '#241C2A',
  surfaceAlt: '#2F2536',
  border: '#3A2F43',
  text: '#FBEFE7',
  muted: '#B8A6AE',
  faint: '#7F6C78',
  primary: '#FF8A4C',
  primaryInk: '#FF9A62',
  primarySoft: '#FF8A4C26',
  onPrimary: '#2A1206',
  secondary: '#FF5D8F',
  secondaryInk: '#FF7AA3',
  secondarySoft: '#FF5D8F24',
  accent: '#FFC85C',
  accentInk: '#FFD27A',
  accentSoft: '#FFC85C24',
  onAccent: '#2B1D05',
  danger: '#FF6B6B',
  dangerSoft: '#FF6B6B1F',
  /** Dusk "sunset scene" card used for the home hero. */
  dusk: '#3B2142',
  duskInk: '#FFF4EC',
  duskMuted: 'rgba(255,244,236,0.72)',
  duskTrack: 'rgba(255,244,236,0.16)',
};

const light: typeof dark = {
  scheme: 'light',
  bg: '#FBF4EE',
  surface: '#FFFFFF',
  surfaceAlt: '#F6ECE4',
  border: '#EEDFD3',
  text: '#2B1D24',
  muted: '#6D5960',
  faint: '#A28F96',
  primary: '#F47A3D',
  primaryInk: '#C2410C',
  primarySoft: '#FDE6D8',
  onPrimary: '#2A1206',
  secondary: '#EC5A86',
  secondaryInk: '#BE2F62',
  secondarySoft: '#FCE3EB',
  accent: '#F5B63F',
  accentInk: '#9A5B05',
  accentSoft: '#FDF0D5',
  onAccent: '#2B1D05',
  danger: '#C62828',
  dangerSoft: '#FBE4E4',
  dusk: '#3B2142',
  duskInk: '#FFF4EC',
  duskMuted: 'rgba(255,244,236,0.72)',
  duskTrack: 'rgba(255,244,236,0.16)',
};

export type Colors = typeof dark;

export function useColors(): Colors {
  return useColorScheme() === 'light' ? light : dark;
}

/** 4-pt spacing scale. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const font = {
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
  bold: 'SpaceGrotesk_700Bold',
} as const;

/** Type scale. Use through the <T> component so every screen matches. */
export const type = {
  display: { fontFamily: font.bold, fontSize: 32, letterSpacing: -1, lineHeight: 38 },
  title: { fontFamily: font.bold, fontSize: 22, letterSpacing: -0.5, lineHeight: 28 },
  heading: { fontFamily: font.semibold, fontSize: 17, letterSpacing: -0.2, lineHeight: 22 },
  body: { fontFamily: font.medium, fontSize: 16, lineHeight: 22 },
  caption: { fontFamily: font.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: font.semibold, fontSize: 11, letterSpacing: 1.2, textTransform: 'uppercase' },
  metric: { fontFamily: font.bold, fontSize: 40, letterSpacing: -1.5, lineHeight: 44 },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/**
 * Rotating tints for icon tiles (bundles, groups) so lists have some color
 * play while staying inside the palette. Returns [background, ink].
 */
export function tileTint(c: Colors, index: number): [string, string] {
  const tints: [string, string][] = [
    [c.primarySoft, c.primaryInk],
    [c.secondarySoft, c.secondaryInk],
    [c.accentSoft, c.accentInk],
  ];
  return tints[((index % tints.length) + tints.length) % tints.length];
}

/** Card elevation: soft warm shadow in light mode, hairline border in dark. */
export function elevated(c: Colors): ViewStyle {
  return c.scheme === 'light'
    ? { backgroundColor: c.surface, boxShadow: '0px 4px 18px rgba(120,70,40,0.08)' }
    : { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border };
}
