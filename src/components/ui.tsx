import Ionicons from '@expo/vector-icons/Ionicons';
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
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { haptics } from '@/lib/haptics';
import { goBack } from '@/lib/navigation';
import { elevated, font, radius, space, type, useColors, type Colors, type TypeVariant } from '@/lib/theme';

const SPRING = { damping: 16, stiffness: 240 };
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
export type IconName = keyof typeof Ionicons.glyphMap;

// ─── Typography ──────────────────────────────────────────────────────────────

export type Tone =
  | 'text'
  | 'muted'
  | 'faint'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'danger'
  | 'onPrimary'
  | 'duskInk'
  | 'duskMuted';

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

// ─── Sunset scene ────────────────────────────────────────────────────────────

/**
 * The app's signature card: deep dusk background with a sun on the right.
 * Use it for the one most important summary on a screen.
 */
export function DuskCard({
  children,
  onPress,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const base = [styles.dusk, { backgroundColor: c.dusk }, style];
  return onPress ? (
    <Tappable onPress={onPress} scaleTo={0.98} style={base}>
      {children}
    </Tappable>
  ) : (
    <View style={base}>{children}</View>
  );
}

/**
 * A solid sun inside fine concentric rings — holds a number or emoji.
 * `morning` swaps the terracotta sun for a gold one.
 */
export function Sun({ children, size = 88, morning }: { children: ReactNode; size?: number; morning?: boolean }) {
  const c = useColors();
  const sun = morning ? c.duskGold : c.duskSun;
  const ring = (scale: number, opacity: number) => (
    <View
      style={[
        styles.halo,
        { width: size * scale, height: size * scale, borderWidth: 1, borderColor: sun, opacity },
      ]}
    />
  );
  return (
    <View style={[styles.center, { width: size + 4, height: size + 4 }]} pointerEvents="none">
      <View style={[styles.halo, { width: size * 1.32, height: size * 1.32, backgroundColor: sun, opacity: 0.1 }]} />
      {ring(1.32, 0.45)}
      {ring(1.7, 0.25)}
      {ring(2.15, 0.12)}
      <View style={[styles.center, { width: size, height: size, borderRadius: size / 2, backgroundColor: sun }]}>
        {children}
      </View>
    </View>
  );
}

/** Big number + small label, styled to sit inside a <Sun>. */
export function SunValue({ value, label }: { value: string | number; label?: string }) {
  const c = useColors();
  return (
    <>
      <T variant="metric" style={{ color: c.dusk, fontSize: 32, lineHeight: 36 }}>
        {value}
      </T>
      {label ? (
        <T variant="label" style={{ color: c.dusk, fontSize: 8.5, letterSpacing: 1.6, marginTop: -2 }}>
          {label}
        </T>
      ) : null}
    </>
  );
}

/** Small colored dot + uppercase label, for the top line of a dusk card. */
export function Kicker({ children, color }: { children: ReactNode; color?: string }) {
  const c = useColors();
  const tint = color ?? c.duskGold;
  return (
    <View style={styles.kicker}>
      <View style={[styles.kickerDot, { backgroundColor: tint }]} />
      <T variant="label" style={{ color: tint }}>
        {children}
      </T>
    </View>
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
  // Primary is solid ink; the others are quiet outlines so one action leads.
  const bg = variant === 'primary' ? c.ink : 'transparent';
  const fg = variant === 'primary' ? c.onInk : variant === 'danger' ? c.danger : c.text;
  const border = variant === 'primary' ? c.ink : variant === 'danger' ? c.dangerSoft : c.border;
  return (
    <Tappable
      accessibilityRole="button"
      accessibilityLabel={title}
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
        { backgroundColor: bg, borderColor: border },
        disabled && { opacity: 0.35 },
      ]}
    >
      {icon && <Ionicons name={icon} size={compact ? 16 : 18} color={fg} />}
      <Text style={[type.body, { color: fg, fontFamily: font.semibold, letterSpacing: 0.2 }, compact && { fontSize: 13.5 }]}>
        {title}
      </Text>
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
        filled ? { backgroundColor: c.ink } : elevated(c),
      ]}
    >
      <Ionicons name={icon} size={size * 0.44} color={filled ? c.onInk : c.text} />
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
          { backgroundColor: c.surface, borderColor: focused ? c.ink : c.border },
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

/** Selectable pill: hairline outline when off, solid ink when on. */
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
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      scaleTo={0.94}
      onPress={onPress}
      style={[
        styles.chip,
        selected ? { backgroundColor: c.ink, borderColor: c.ink } : { backgroundColor: 'transparent', borderColor: c.border },
      ]}
    >
      {emoji ? <Text style={{ fontSize: 14 }}>{emoji}</Text> : null}
      <Text style={[type.caption, { fontFamily: font.medium, fontSize: 13.5, color: selected ? c.onInk : c.text }]}>
        {label}
      </Text>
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
      style={[styles.toggleTrack, { backgroundColor: value ? c.primary : c.surfaceAlt, borderColor: value ? c.primary : c.border }]}
    >
      <Animated.View style={[styles.toggleKnob, knob]} />
    </Pressable>
  );
}

/** Segmented control with a thumb that slides between options. */
export function Segment({
  options,
  value,
  onChange,
}: {
  options: string[];
  value: number;
  onChange: (i: number) => void;
}) {
  const c = useColors();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const itemWidth = width > 0 ? (width - 8) / options.length : 0;
  useEffect(() => {
    x.value = withSpring(value * itemWidth, SPRING);
  }, [value, itemWidth, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.segment, { backgroundColor: c.surfaceAlt }]}>
      {itemWidth > 0 && (
        <Animated.View style={[styles.segmentThumb, elevated(c), { width: itemWidth, borderWidth: 0 }, thumb]} />
      )}
      {options.map((label, i) => (
        <Pressable
          key={label}
          accessibilityRole="tab"
          accessibilityState={{ selected: i === value }}
          onPress={() => {
            haptics.select();
            onChange(i);
          }}
          style={styles.segmentItem}
        >
          <T variant="caption" tone={i === value ? 'text' : 'muted'} style={{ fontFamily: font.semibold, fontSize: 13 }}>
            {label}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

// ─── Checklist ───────────────────────────────────────────────────────────────

/** Fine circle that fills with terracotta and pops when ticked. */
export function CheckBox({ checked, size = 24 }: { checked: boolean; size?: number }) {
  const c = useColors();
  const p = useSharedValue(checked ? 1 : 0);
  const pop = useSharedValue(1);
  useEffect(() => {
    p.value = withTiming(checked ? 1 : 0, { duration: 160 });
    if (checked) pop.value = withSequence(withTiming(1.18, { duration: 100 }), withSpring(1, SPRING));
  }, [checked, p, pop]);
  const fill = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scale: 0.5 + p.value * 0.5 }] }));
  const wrap = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Animated.View
      style={[
        { width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: checked ? c.primary : c.faint },
        styles.center,
        wrap,
      ]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: c.primary, borderRadius: size / 2 }, fill]}>
        <Ionicons name="checkmark" size={size * 0.62} color={c.onPrimary} />
      </Animated.View>
    </Animated.View>
  );
}

export function CheckRow({
  label,
  detail,
  checked,
  onToggle,
  badge,
  last,
  buying,
  onBuy,
  quantity,
  onQuantity,
}: {
  label: string;
  detail?: string;
  checked: boolean;
  onToggle: () => void;
  badge?: string;
  last?: boolean;
  /** Whether the item is on the shopping list; shows a cart toggle when onBuy is set. */
  buying?: boolean;
  onBuy?: () => void;
  /** How many to pack. With onQuantity, tapping the amount opens a − / + stepper. */
  quantity?: number;
  onQuantity?: (quantity: number) => void;
}) {
  const c = useColors();
  const [editing, setEditing] = useState(false);
  const amount = quantity ?? 1;
  const step = (delta: number) => {
    haptics.select();
    onQuantity?.(Math.max(1, amount + delta));
  };
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={() => {
        haptics.select();
        onToggle();
      }}
      style={({ pressed }) => [
        styles.checkRow,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border },
        pressed && { opacity: 0.6 },
      ]}
    >
      <CheckBox checked={checked} />
      <View style={{ flex: 1 }}>
        <T variant="body" tone={checked ? 'faint' : 'text'} style={checked && { textDecorationLine: 'line-through' }}>
          {label}
        </T>
        {detail ? <T variant="caption" tone="muted">{detail}</T> : null}
      </View>
      {onQuantity && editing ? (
        <View style={[styles.stepper, { backgroundColor: c.surfaceAlt }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Fewer ${label}`} hitSlop={6} onPress={() => step(-1)} style={styles.stepBtn}>
            <Ionicons name="remove" size={16} color={amount > 1 ? c.text : c.faint} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Done" onPress={() => setEditing(false)}>
            <T variant="caption" style={{ fontFamily: font.bold, minWidth: 22, textAlign: 'center' }}>
              {amount}
            </T>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`More ${label}`} hitSlop={6} onPress={() => step(1)} style={styles.stepBtn}>
            <Ionicons name="add" size={16} color={c.text} />
          </Pressable>
        </View>
      ) : onQuantity ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Change how many ${label} to pack, now ${amount}`}
          hitSlop={6}
          onPress={() => {
            haptics.select();
            setEditing(true);
          }}
          style={[styles.badge, { borderColor: c.border }]}
        >
          <T variant="caption" tone={amount > 1 ? 'primary' : 'faint'} style={{ fontFamily: font.semibold }}>
            ×{amount}
          </T>
        </Pressable>
      ) : badge ? (
        <View style={[styles.badge, { borderColor: c.border }]}>
          <T variant="caption" tone="primary" style={{ fontFamily: font.semibold }}>
            {badge}
          </T>
        </View>
      ) : null}
      {onBuy ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={buying ? `Remove ${label} from shopping list` : `Need to buy ${label}`}
          accessibilityState={{ selected: buying }}
          hitSlop={8}
          onPress={() => {
            haptics.select();
            onBuy();
          }}
          style={[styles.buy, buying && { backgroundColor: c.secondarySoft }]}
        >
          <Ionicons name={buying ? 'cart' : 'cart-outline'} size={17} color={buying ? c.secondaryInk : c.faint} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

// ─── Progress ────────────────────────────────────────────────────────────────

/** Track with a solid fill — primary while in progress, accent when done. */
export function ProgressBar({
  done,
  total,
  height = 5,
  trackColor,
  fillColor,
}: {
  done: number;
  total: number;
  height?: number;
  trackColor?: string;
  fillColor?: string;
}) {
  const c = useColors();
  const pct = useSharedValue(0);
  const complete = total > 0 && done === total;
  useEffect(() => {
    pct.value = withTiming(total === 0 ? 0 : done / total, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [done, total, pct]);
  const fill = useAnimatedStyle(() => ({ width: `${pct.value * 100}%` }));
  return (
    <View style={[styles.track, { height, backgroundColor: trackColor ?? c.surfaceAlt }]}>
      <Animated.View
        style={[styles.fill, { backgroundColor: fillColor ?? (complete ? c.accent : c.primary) }, fill]}
      />
    </View>
  );
}

// ─── Layout ──────────────────────────────────────────────────────────────────

export function SectionHeader({
  title,
  action,
  onAction,
  right,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  right?: ReactNode;
}) {
  const c = useColors();
  return (
    <View style={styles.sectionRow}>
      <T variant="section">{title}</T>
      {right}
      {action && onAction ? (
        <Pressable hitSlop={8} onPress={onAction} style={styles.sectionAction}>
          <T variant="caption" tone="muted" style={{ fontFamily: font.semibold }}>
            {action}
          </T>
          <Ionicons name="arrow-forward" size={13} color={c.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Top of every screen: optional back/close, kicker, title and an action slot. */
export function ScreenHeader({
  title,
  subtitle,
  back,
  right,
  sheet,
}: {
  title: string;
  subtitle?: string;
  back?: 'back' | 'close';
  right?: ReactNode;
  /** Inside an iOS sheet the status bar isn't overlapped, so skip the top inset. */
  sheet?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: (sheet ? 0 : insets.top) + space.md }]}>
      {back ? (
        <View style={styles.headerBar}>
          <IconButton
            icon={back === 'close' ? 'close' : 'chevron-back'}
            label={back === 'close' ? 'Close' : 'Back'}
            onPress={goBack}
          />
          <View style={{ flex: 1 }} />
          {right}
        </View>
      ) : null}
      <View style={[styles.headerTitleRow, back && { marginTop: space.lg }]}>
        <View style={{ flex: 1 }}>
          {subtitle ? (
            <T variant="label" tone="muted" style={{ marginBottom: space.sm }}>
              {subtitle}
            </T>
          ) : null}
          <T variant="display" numberOfLines={2}>
            {title}
          </T>
        </View>
        {!back && right}
      </View>
    </View>
  );
}

/** Big emoji that gently floats up and down. */
export function FloatingEmoji({ emoji, size = 48 }: { emoji: string; size?: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
    );
  }, [y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.Text style={[{ fontSize: size }, style]}>{emoji}</Animated.Text>;
}

/** Emoji on a soft tile — the icon style for bundles everywhere. */
export function EmojiBadge({ emoji, size = 44, bg }: { emoji: string; size?: number; bg?: string }) {
  const c = useColors();
  return (
    <View style={[{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: bg ?? c.surfaceAlt }, styles.center]}>
      <Text style={{ fontSize: size * 0.5 }}>{emoji}</Text>
    </View>
  );
}

export function EmptyState({ emoji, title, body }: { emoji: string; title: string; body: string }) {
  const c = useColors();
  return (
    <View style={styles.empty}>
      <View style={[styles.emptySky, { backgroundColor: c.dusk }, styles.center]}>
        <Sun size={76}>
          <FloatingEmoji emoji={emoji} size={36} />
        </Sun>
      </View>
      <T variant="title" style={{ textAlign: 'center' }}>
        {title}
      </T>
      <T variant="body" tone="muted" style={{ textAlign: 'center', fontFamily: font.regular }}>
        {body}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: radius.lg, padding: space.lg },
  dusk: { borderRadius: radius.xl, padding: space.xl, gap: space.xl, overflow: 'hidden' },
  halo: { position: 'absolute', borderRadius: 999 },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kickerDot: { width: 6, height: 6, borderRadius: 3 },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingVertical: 15,
    paddingHorizontal: space.xl,
    minHeight: 54,
  },
  buttonCompact: { paddingVertical: 9, paddingHorizontal: space.lg, minHeight: 40 },
  field: { borderRadius: radius.md, paddingHorizontal: space.lg, borderWidth: 1 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 15,
  },
  toggleTrack: { width: 52, height: 30, borderRadius: 15, borderWidth: 1, justifyContent: 'center' },
  toggleKnob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' },
  segment: { flexDirection: 'row', borderRadius: radius.md, padding: 4 },
  segmentThumb: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: radius.sm },
  segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 15 },
  badge: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 2 },
  buy: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, paddingHorizontal: 4, paddingVertical: 2, gap: 2 },
  stepBtn: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  track: { borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space.lg,
  },
  sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  header: { paddingHorizontal: space.xl, paddingBottom: space.lg },
  headerBar: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  headerTitleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.md },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl, paddingHorizontal: space.xl },
  emptySky: { width: 132, height: 132, borderRadius: 40, marginBottom: space.sm, overflow: 'hidden' },
});
