import { StyleSheet, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Pack It Up design system — Earthy Minimal.
 *
 * Five brand colors, used exactly as specified:
 *   Primary    #2E3A2F  deep forest — text, buttons, checks, progress, hero cards
 *   Secondary  #6B7F5B  sage        — completion ("all packed", finished bundles)
 *   Tertiary   #D9C9B2  sand        — soft surfaces, tracks, labels on hero cards
 *   Accent     #C96F4F  terracotta  — the sun, and anything needing attention
 *   Background #F8F6EE  warm white  — the page
 *
 * Token names describe the job, so: `primary` = Primary, `accent` = the
 * completion color (Secondary sage), `secondary` = the attention color
 * (Accent terracotta), `tertiary` = Tertiary sand. "Soft" variants are light
 * tints of the same hue for backgrounds; "Ink" variants are the readable text
 * shade. No gradients. Type pairs Instrument Serif with Plus Jakarta Sans.
 */

const FOREST = '#2E3A2F';
const SAGE = '#6B7F5B';
const SAND = '#D9C9B2';
const TERRACOTTA = '#C96F4F';
const CREAM = '#F8F6EE';

const light = {
  scheme: 'light' as 'dark' | 'light',
  bg: CREAM,
  surface: '#FFFFFF',
  surfaceAlt: '#F0EBE1',
  border: '#E6DED0',
  text: FOREST,
  muted: '#6B7268',
  faint: '#A4A89D',
  ink: FOREST,
  onInk: CREAM,
  primary: FOREST,
  primaryInk: FOREST,
  primarySoft: '#E4E8E1',
  onPrimary: CREAM,
  secondary: TERRACOTTA,
  secondaryInk: '#A9563A',
  secondarySoft: '#F5E3DB',
  accent: SAGE,
  accentInk: '#56684A',
  accentSoft: '#E5EADF',
  onAccent: CREAM,
  tertiary: SAND,
  tertiarySoft: '#F1EADF',
  danger: '#B3261E',
  dangerSoft: '#F6DEDB',
  /** The signature hero card: forest, with a terracotta sun. */
  dusk: FOREST,
  duskInk: CREAM,
  duskMuted: 'rgba(248,246,238,0.7)',
  duskTrack: 'rgba(248,246,238,0.16)',
  duskSun: TERRACOTTA,
  duskGold: SAND,
};

const dark: typeof light = {
  scheme: 'dark',
  bg: '#141915',
  surface: '#1C231D',
  surfaceAlt: '#252E26',
  border: '#2F3A30',
  text: CREAM,
  muted: '#A7AD9F',
  faint: '#6C7467',
  ink: CREAM,
  onInk: FOREST,
  primary: SAND,
  primaryInk: SAND,
  primarySoft: '#D9C9B21F',
  onPrimary: FOREST,
  secondary: TERRACOTTA,
  secondaryInk: '#E08A6B',
  secondarySoft: '#C96F4F24',
  accent: SAGE,
  accentInk: '#9DB08B',
  accentSoft: '#6B7F5B33',
  onAccent: CREAM,
  tertiary: SAND,
  tertiarySoft: '#D9C9B21A',
  danger: '#F2867C',
  dangerSoft: '#F2867C1F',
  dusk: FOREST,
  duskInk: CREAM,
  duskMuted: 'rgba(248,246,238,0.68)',
  duskTrack: 'rgba(248,246,238,0.14)',
  duskSun: TERRACOTTA,
  duskGold: SAND,
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'light' ? light : dark;
}

/** 4-pt spacing scale. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 22, xxl: 30, xxxl: 44 } as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 } as const;

export const font = {
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

/** Type scale. Use through the <T> component so every screen matches. */
export const type = {
  display: { fontFamily: font.serif, fontSize: 42, letterSpacing: -0.6, lineHeight: 46 },
  title: { fontFamily: font.serif, fontSize: 32, letterSpacing: -0.4, lineHeight: 36 },
  section: { fontFamily: font.serif, fontSize: 25, letterSpacing: -0.2, lineHeight: 30 },
  heading: { fontFamily: font.semibold, fontSize: 15.5, letterSpacing: -0.1, lineHeight: 21 },
  body: { fontFamily: font.medium, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: font.regular, fontSize: 12.5, lineHeight: 17 },
  label: { fontFamily: font.semibold, fontSize: 10, letterSpacing: 2, textTransform: 'uppercase' },
  metric: { fontFamily: font.serif, fontSize: 56, letterSpacing: -1, lineHeight: 58 },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/**
 * Rotating tints for icon tiles (bundles, groups) so lists have some color
 * play while staying inside the palette. Returns [background, ink].
 */
export function tileTint(c: Colors, index: number): [string, string] {
  const tints: [string, string][] = [
    [c.tertiarySoft, c.text],
    [c.accentSoft, c.accentInk],
    [c.secondarySoft, c.secondaryInk],
  ];
  return tints[((index % tints.length) + tints.length) % tints.length];
}

/** Card elevation: hairline border plus, by day, a barely-there shadow. */
export function elevated(c: Colors): ViewStyle {
  return c.scheme === 'light'
    ? {
        backgroundColor: c.surface,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: c.border,
        boxShadow: '0px 1px 2px rgba(46,58,47,0.04), 0px 10px 28px rgba(46,58,47,0.06)',
      }
    : { backgroundColor: c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border };
}
