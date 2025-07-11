import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Card, EmojiBadge, ScreenHeader, T } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { LIBRARY, type LibraryBundle } from '@/lib/library';
import { useStore } from '@/lib/store';
import { font, radius, space, tileTint, useColors } from '@/lib/theme';

/** Ready-made bundles to add with one tap. */
export default function LibraryScreen() {
  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <ScreenHeader back="back" subtitle="Ready-made bundles" title="Bundle library" />
      <View style={styles.body}>
        <T variant="caption" tone="muted">
          Add one, then edit it to fit how you pack.
        </T>
        {LIBRARY.map((b, i) => (
          <Animated.View key={b.name} entering={FadeInDown.delay(i * 40).duration(350)}>
            <LibraryCard bundle={b} index={i} />
          </Animated.View>
        ))}
      </View>
    </ScrollView>
  );
}

function LibraryCard({ bundle, index }: { bundle: LibraryBundle; index: number }) {
  const c = useColors();
  const { state, addLibraryBundle } = useStore();
  const existing = state.bundles.find((b) => b.name.toLowerCase() === bundle.name.toLowerCase());
  const names = bundle.items.map((it) => (typeof it === 'string' ? it : it[0]));

  return (
    <Card style={{ gap: space.md }}>
      <View style={styles.head}>
        <EmojiBadge emoji={bundle.emoji} size={48} bg={tileTint(c, index)[0]} />
        <View style={{ flex: 1 }}>
          <T variant="section" style={{ fontSize: 18, lineHeight: 23 }}>
            {bundle.name}
          </T>
          <T variant="caption" tone="muted">
            {bundle.description} · {names.length} items
          </T>
        </View>
        {existing ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${bundle.name}`}
            onPress={() => router.push({ pathname: '/bundle/[id]', params: { id: existing.id } })}
            style={styles.added}
          >
            <Ionicons name="checkmark" size={15} color={c.accentInk} />
            <T variant="caption" tone="accent" style={{ fontFamily: font.semibold }}>
              Added
            </T>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${bundle.name}`}
            onPress={() => {
              haptics.success();
              addLibraryBundle(bundle);
            }}
            style={[styles.add, { backgroundColor: c.ink }]}
          >
            <Ionicons name="add" size={15} color={c.onInk} />
            <T variant="caption" style={{ color: c.onInk, fontFamily: font.semibold }}>
              Add
            </T>
          </Pressable>
        )}
      </View>
      <T variant="caption" tone="muted" numberOfLines={2}>
        {names.join(' · ')}
      </T>
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 48 },
  body: { paddingHorizontal: space.xl, gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  add: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 14 },
  added: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 8 },
});
