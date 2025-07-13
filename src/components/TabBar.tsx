import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { T } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { font, radius, space, useColors } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

const ICONS: Record<string, [IconName, IconName]> = {
  index: ['home', 'home-outline'],
  bundles: ['cube', 'cube-outline'],
  daily: ['sunny', 'sunny-outline'],
  you: ['person', 'person-outline'],
};

/** Quiet bottom bar; the active tab is drawn in ink with a small terracotta dot. */
export function TabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        { backgroundColor: c.surface, borderTopColor: c.border, paddingBottom: Math.max(insets.bottom, space.sm) },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const title = descriptors[route.key].options.title ?? route.name;
        const [on, off] = ICONS[route.name] ?? ['ellipse', 'ellipse-outline'];

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={title}
            onPress={() => {
              if (focused) return;
              haptics.select();
              navigateToTab(route.key);
            }}
            style={styles.item}
          >
            <View style={styles.pill}>
              <Ionicons name={focused ? on : off} size={22} color={focused ? c.ink : c.faint} />
              {focused && <View style={[styles.dot, { backgroundColor: c.secondary }]} />}
            </View>
            <T variant="caption" tone={focused ? 'text' : 'faint'} style={{ fontSize: 10.5, fontFamily: font.semibold, letterSpacing: 0.3 }}>
              {title}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: space.sm },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  pill: { width: 56, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 2, right: 14, width: 5, height: 5, borderRadius: 3 },
});
