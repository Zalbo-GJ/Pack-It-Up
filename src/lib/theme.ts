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
