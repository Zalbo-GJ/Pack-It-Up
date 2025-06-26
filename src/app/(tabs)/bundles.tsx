import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Card, CardButton, EmojiBadge, IconButton, ScreenHeader, SectionHeader, T, Tappable } from '@/components/ui';
import { formatDay } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { font, radius, space, tileTint, useColors } from '@/lib/theme';
import type { Bundle } from '@/lib/types';

export default function BundlesScreen() {
  const c = useColors();
  const { state, createBundle } = useStore();

  const onNew = () => {
    const bundle = createBundle('New bundle', '📦');
    router.push({ pathname: '/bundle/[id]', params: { id: bundle.id, isNew: '1' } });
  };

  const itemCount = state.bundles.reduce((n, b) => n + b.items.length, 0);

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <ScreenHeader
        subtitle={`${state.bundles.length} kits · ${itemCount} items`}
        title="Bundles"
        right={<IconButton icon="add" label="New bundle" filled onPress={onNew} />}
      />
      <View style={styles.grid}>
        {state.bundles.map((bundle, i) => (
          <Animated.View key={bundle.id} entering={FadeInDown.delay(i * 40).duration(350)} style={styles.cell}>
            <BundleTile bundle={bundle} index={i} />
          </Animated.View>
        ))}
        <Animated.View entering={FadeInDown.delay(state.bundles.length * 40).duration(350)} style={styles.cell}>
          <Tappable
            accessibilityRole="button"
            accessibilityLabel="New bundle"
            onPress={onNew}
            style={[styles.tile, styles.newTile, { borderColor: c.border }]}
          >
            <View style={[styles.newIcon, { backgroundColor: c.primarySoft }]}>
              <Ionicons name="add" size={26} color={c.primaryInk} />
            </View>
            <T variant="body" tone="primary" style={{ fontFamily: font.semibold }}>
              New bundle
            </T>
          </Tappable>
        </Animated.View>
      </View>
      <ForgotLog />
    </ScrollView>
  );
}

/** Everything you've logged as forgotten, so the list can be tidied. */
function ForgotLog() {
  const c = useColors();
  const { state, dismissForgotten } = useStore();
  if (state.forgotten.length === 0) return null;
  return (
    <View style={{ paddingHorizontal: space.xl, gap: space.md }}>
      <SectionHeader title="Forgot-it log" />
      <Card style={{ paddingVertical: space.xs }}>
        {state.forgotten.map((f, i) => {
          const bundle = state.bundles.find((b) => b.id === f.bundleId);
          return (
            <View key={f.id} style={[styles.logRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}>
              <View style={{ flex: 1 }}>
                <T variant="body">{f.name}</T>
                <T variant="caption" tone="muted">
                  Forgot on {f.tripName} · {formatDay(f.loggedOn)}
                  {bundle ? ` · now in ${bundle.name}` : ''}
                </T>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${f.name} from the log`}
                hitSlop={8}
                onPress={() => dismissForgotten(f.id)}
              >
                <Ionicons name="close" size={18} color={c.faint} />
              </Pressable>
            </View>
          );
        })}
      </Card>
      <T variant="caption" tone="muted">
        Logged items are suggested when you plan your next trip.
      </T>
    </View>
  );
}

function BundleTile({ bundle, index }: { bundle: Bundle; index: number }) {
  const c = useColors();
  const [tileBg, tileInk] = tileTint(c, index);
  return (
    <CardButton
      onPress={() => router.push({ pathname: '/bundle/[id]', params: { id: bundle.id } })}
      style={[styles.tile, { justifyContent: 'space-between' }]}
    >
      <View style={styles.tileTop}>
        <EmojiBadge emoji={bundle.emoji} size={50} bg={tileBg} />
        <View style={[styles.count, { backgroundColor: tileBg }]}>
          <T variant="caption" style={{ color: tileInk, fontFamily: font.bold }}>
            {bundle.items.length}
          </T>
        </View>
      </View>
      <View style={{ gap: 2 }}>
        {/* Two lines tall even for short names, so every tile lines up. */}
        <T variant="section" numberOfLines={2} style={{ fontSize: 17, lineHeight: 22, minHeight: 44 }}>
          {bundle.name}
        </T>
        <T variant="caption" tone="muted" numberOfLines={2}>
          {bundle.items.length === 0 ? 'Tap to add items' : bundle.items.map((i) => i.name).join(' · ')}
        </T>
      </View>
    </CardButton>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 48 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space.md },
  cell: { width: '50%', padding: space.sm },
  tile: { borderRadius: radius.lg, padding: space.lg, minHeight: 184, gap: space.md },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  count: { minWidth: 28, borderRadius: radius.pill, paddingHorizontal: 9, paddingVertical: 3, alignItems: 'center' },
  newTile: { borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  newIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  logRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
});
