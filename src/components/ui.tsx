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

/** Springs down a little while held — the press feedback for every tappable thing. */
export function Tappable({
  children,
  style,
  scaleTo = 0.97,
  onPress,
  haptic = true,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: boolean;
}) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPress={(e) => {
        if (haptic) haptics.select();
        onPress?.(e);
      }}
      onPressIn={() => scale.set(withSpring(scaleTo, SPRING))}
      onPressOut={() => scale.set(withSpring(1, SPRING))}
      style={[style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** A tappable card. */
export function CardButton({
  children,
  style,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <Tappable {...rest} style={[styles.card, elevated(c), style]}>
      {children}
    </Tappable>
  );
}

// ─── Buttons ─────────────────────────────────────────────────────────────────

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  compact,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  compact?: boolean;
}) {
  const c = useColors();
  const bg = variant === 'primary' ? c.primary : variant === 'danger' ? c.dangerSoft : c.primarySoft;
  const fg = variant === 'primary' ? c.onPrimary : variant === 'danger' ? c.danger : c.primaryInk;
  return (
    <Tappable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      haptic={false}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={[
        styles.button,
        compact && styles.buttonCompact,
        { backgroundColor: bg },
        disabled && { opacity: 0.4 },
      ]}
    >
      {icon && <Ionicons name={icon} size={compact ? 17 : 19} color={fg} />}
      <Text style={[type.body, { color: fg, fontFamily: font.bold }, compact && { fontSize: 14 }]}>{title}</Text>
    </Tappable>
  );
}

/** Round icon button (back, close, edit, add…). */
export function IconButton({
  icon,
  onPress,
  label,
  filled,
  size = 42,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  filled?: boolean;
  size?: number;
}) {
  const c = useColors();
  return (
    <Tappable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      scaleTo={0.9}
      onPress={onPress}
      style={[
        styles.center,
        { width: size, height: size, borderRadius: size / 2 },
        filled ? { backgroundColor: c.primary } : elevated(c),
      ]}
    >
      <Ionicons name={icon} size={size * 0.48} color={filled ? c.onPrimary : c.text} />
    </Tappable>
  );
}

// ─── Inputs ──────────────────────────────────────────────────────────────────

export function Field(props: TextInputProps & { label?: string; inputStyle?: StyleProp<TextStyle> }) {
  const c = useColors();
  const { label, inputStyle, onFocus, onBlur, ...rest } = props;
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: space.sm }}>
      {label && <T variant="label" tone="muted">{label}</T>}
      <View
        style={[
          styles.field,
          { backgroundColor: c.surface, borderColor: focused ? c.primary : c.border },
        ]}
      >
        <TextInput
          placeholderTextColor={c.faint}
          selectionColor={c.primary}
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[type.body, { color: c.text, paddingVertical: space.md }, inputStyle]}
        />
      </View>
    </View>
  );
}

/** Selectable pill: outlined when off, filled with primary when on. */
export function Chip({
  label,
  emoji,
  selected,
  onPress,
}: {
  label: string;
  emoji?: string;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Tappable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      scaleTo={0.94}
      onPress={onPress}
      style={[
        styles.chip,
        selected
          ? { backgroundColor: c.primary, borderColor: c.primary }
          : { backgroundColor: c.surface, borderColor: c.border },
      ]}
    >
      {emoji ? <Text style={{ fontSize: 15 }}>{emoji}</Text> : null}
      <Text style={[type.caption, { fontFamily: font.semibold, fontSize: 14, color: selected ? c.onPrimary : c.text }]}>
        {label}
      </Text>
      {selected && <Ionicons name="checkmark" size={15} color={c.onPrimary} />}
    </Tappable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const c = useColors();
  const x = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    x.value = withSpring(value ? 1 : 0, SPRING);
  }, [value, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: 3 + x.value * 22 }] }));

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => {
        haptics.select();
        onChange(!value);
      }}
      style={[styles.toggleTrack, { backgroundColor: value ? c.primary : c.surfaceAlt }]}
    >
      <Animated.View style={[styles.toggleKnob, knob]} />
    </Pressable>
  );
}
