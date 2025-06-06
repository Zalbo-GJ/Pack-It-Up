import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';

import { haptics } from '@/lib/haptics';
import { elevated, font, radius, space, type, useColors, type Colors, type TypeVariant } from '@/lib/theme';

const SPRING = { damping: 16, stiffness: 240 };
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export type IconName = keyof typeof Ionicons.glyphMap;

// ─── Typography ──────────────────────────────────────────────────────────────

export type Tone = 'text' | 'muted' | 'faint' | 'primary' | 'secondary' | 'accent' | 'danger' | 'onPrimary';

/** Text colors per tone — brand tones use their contrast-checked "ink". */
export function toneColor(c: Colors, tone: Tone): string {
  switch (tone) {
    case 'primary':
      return c.primaryInk;
    case 'secondary':
      return c.secondaryInk;
    case 'accent':
      return c.accentInk;
    default:
      return c[tone];
  }
}

/** The only text component screens use, so type stays on-scale everywhere. */
export function T({
  variant = 'body',
  tone = 'text',
  style,
  ...rest
}: TextProps & { variant?: TypeVariant; tone?: Tone; style?: StyleProp<TextStyle> }) {
  const c = useColors();
  return <Text {...rest} style={[type[variant], { color: toneColor(c, tone) }, style]} />;
}

// ─── Surfaces & pressables ───────────────────────────────────────────────────

export function Card({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return <View style={[styles.card, elevated(c), style]}>{children}</View>;
}
