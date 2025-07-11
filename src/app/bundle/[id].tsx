import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOutLeft, LinearTransition, ZoomIn } from 'react-native-reanimated';

import {
  Button,
  Card,
  DuskCard,
  EmptyState,
  FloatingEmoji,
  Kicker,
  ScreenHeader,
  SectionHeader,
  Sun,
  T,
  Tappable,
} from '@/components/ui';
import { confirmDestructive } from '@/lib/confirm';
import { goBack } from '@/lib/navigation';
import { haptics } from '@/lib/haptics';
import { parseQuickAdd } from '@/lib/quickadd';
import { useStore } from '@/lib/store';
import { font, radius, space, type, useColors } from '@/lib/theme';
import type { Item } from '@/lib/types';

const EMOJIS = ['📦', '🪥', '🧼', '👕', '🔌', '🛂', '💊', '🔑', '🏖️', '⛺', '💼', '🏋️', '👶', '🐶', '📷', '🎒', '🧴', '🎮', '📚', '🩱'];

/** Quantity options, cycled by tapping the chip next to an item. */
const PER_DAYS: (number | null)[] = [null, 1, 2, 3, 7];

function quantityLabel(perDays: number | null) {
  if (perDays === null) return '×1';
  if (perDays === 1) return '1/day';
  if (perDays === 7) return '1/wk';
  return `1/${perDays}d`;
}

export default function BundleScreen() {
  const c = useColors();
  const { id, isNew } = useLocalSearchParams<{ id: string; isNew?: string }>();
  const { state, updateBundle, deleteBundle, addItems, updateItem, removeItem } = useStore();
  const bundle = state.bundles.find((b) => b.id === id);
  const [draft, setDraft] = useState('');

  if (!bundle) {
    return (
      <View style={{ flex: 1 }}>
        <ScreenHeader back="back" title="Not found" />
        <EmptyState emoji="🤷" title="Bundle not found" body="It may have been deleted." />
      </View>
    );
  }

  // Return passes the field's own text: with fast typing, `draft` state can
  // lag a keystroke behind and the item would be lost or merged.
  const submitItem = (text: string = draft) => {
    // "socks, hat and gloves" adds three items.
    const names = parseQuickAdd(text);
    if (names.length === 0) return;
    haptics.select();
    addItems(bundle.id, names);
    setDraft('');
  };

  const cycleQuantity = (item: Item) => {
    const next = PER_DAYS[(PER_DAYS.indexOf(item.perDays) + 1) % PER_DAYS.length];
    updateItem(bundle.id, item.id, { perDays: next });
  };

  const onDelete = () =>
    confirmDestructive(`Delete “${bundle.name}”?`, 'It will also be removed from any trips.', () => {
      deleteBundle(bundle.id);
      goBack();
    });

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <ScreenHeader back="back" title="Edit bundle" />
      <View style={styles.body}>
        <Animated.View entering={FadeInDown.duration(400)}>
          <DuskCard style={styles.hero}>
            <Sun size={84}>
              <FloatingEmoji emoji={bundle.emoji} size={40} key={bundle.emoji} />
            </Sun>
            <TextInput
              value={bundle.name}
              autoFocus={isNew === '1'}
              selectTextOnFocus={isNew === '1'}
              onChangeText={(name) => updateBundle(bundle.id, { name })}
              style={[type.title, styles.nameInput, { color: c.duskInk }]}
              placeholder="Bundle name"
              placeholderTextColor={c.duskMuted}
              selectionColor={c.primary}
            />
            <Kicker>
              {`${bundle.items.length} ${bundle.items.length === 1 ? 'item' : 'items'} · tap the name to rename`}
            </Kicker>
          </DuskCard>
        </Animated.View>

        <SectionHeader title="Icon" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.emojis}>
          {EMOJIS.map((e) => (
            <Tappable
              key={e}
              accessibilityLabel={`Icon ${e}`}
              accessibilityState={{ selected: e === bundle.emoji }}
              scaleTo={0.88}
              onPress={() => updateBundle(bundle.id, { emoji: e })}
              style={[
                styles.emojiBtn,
                e === bundle.emoji
                  ? { borderColor: c.primary, backgroundColor: c.primarySoft }
                  : { borderColor: c.border, backgroundColor: c.surface },
              ]}
            >
              <Text style={{ fontSize: 24 }}>{e}</Text>
            </Tappable>
          ))}
        </ScrollView>

        <SectionHeader title="What’s inside" />
        <Card style={{ paddingVertical: space.sm }}>
          {bundle.items.map((item) => (
            <Animated.View
              key={item.id}
              entering={FadeInDown.duration(250)}
              exiting={FadeOutLeft.duration(200)}
              layout={LinearTransition.duration(220)}
              style={[styles.itemRow, { borderColor: c.border }]}
            >
              <View style={[styles.bullet, { backgroundColor: c.primary }]} />
              <TextInput
                value={item.name}
                onChangeText={(name) => updateItem(bundle.id, item.id, { name })}
                selectionColor={c.primary}
                style={[type.body, styles.itemName, { color: c.text }]}
              />
              <Tappable
                accessibilityRole="button"
                accessibilityLabel="Change quantity"
                scaleTo={0.9}
                onPress={() => cycleQuantity(item)}
                style={[styles.qty, { backgroundColor: item.perDays !== null ? c.primarySoft : c.surfaceAlt }]}
              >
                <T variant="caption" tone={item.perDays ? 'primary' : 'muted'} style={{ fontFamily: font.bold, fontSize: 12 }}>
                  {quantityLabel(item.perDays)}
                </T>
              </Tappable>
              <Tappable
                accessibilityRole="button"
                accessibilityLabel="Pack at the last minute"
                accessibilityState={{ checked: item.lastMinute }}
                scaleTo={0.88}
                onPress={() => updateItem(bundle.id, item.id, { lastMinute: !item.lastMinute })}
                style={[styles.iconBtn, { backgroundColor: item.lastMinute ? c.secondarySoft : c.surfaceAlt }]}
              >
                <Ionicons
                  name={item.lastMinute ? 'alarm' : 'alarm-outline'}
                  size={18}
                  color={item.lastMinute ? c.secondaryInk : c.muted}
                />
              </Tappable>
              <Pressable
                accessibilityLabel={`Remove ${item.name}`}
                hitSlop={8}
                onPress={() => {
                  haptics.warn();
                  removeItem(bundle.id, item.id);
                }}
              >
                <Ionicons name="close" size={20} color={c.faint} />
              </Pressable>
            </Animated.View>
          ))}

          <View style={[styles.addRow, { backgroundColor: c.surfaceAlt }]}>
            <Ionicons name="add" size={20} color={c.primaryInk} />
            <TextInput
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={(e) => submitItem(e.nativeEvent.text)}
              // Keep the field focused after Return so items can be added in a row.
              // `submitBehavior` covers iOS/Android; web only honours `blurOnSubmit`.
              submitBehavior="submit"
              blurOnSubmit={false}
              returnKeyType="done"
              placeholder="Add items — e.g. socks, hat and gloves"
              placeholderTextColor={c.faint}
              selectionColor={c.primary}
              style={[type.body, styles.itemName, { color: c.text }]}
            />
            {draft.trim() ? (
              <Animated.View entering={ZoomIn.springify()}>
                <Pressable onPress={() => submitItem()} hitSlop={8} style={[styles.addBtn, { backgroundColor: c.primary }]}>
                  <T variant="label" tone="onPrimary">Add</T>
                </Pressable>
              </Animated.View>
            ) : null}
          </View>
        </Card>

        <View style={[styles.legend, { backgroundColor: c.surfaceAlt }]}>
          <Legend icon="layers-outline" text="Quantity — tap to scale with trip length (1/day, 1/2d…)" />
          <Legend icon="alarm-outline" text="Last minute — things you still use daily; packed right before you leave" />
        </View>

        <Button title="Delete bundle" variant="danger" icon="trash-outline" onPress={onDelete} />
      </View>
    </ScrollView>
  );
}

function Legend({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
      <Ionicons name={icon} size={16} color={c.primaryInk} style={{ marginTop: 1 }} />
      <T variant="caption" tone="muted" style={{ flex: 1 }}>
        {text}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 64 },
  body: { paddingHorizontal: space.xl, gap: space.lg },
  hero: { alignItems: 'center', gap: space.md, paddingVertical: space.xxl },
  nameInput: { textAlign: 'center', minWidth: 220, paddingVertical: space.xs },
  emojis: { gap: space.md, padding: space.sm },
  emojiBtn: { width: 52, height: 52, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bullet: { width: 6, height: 6, borderRadius: 3 },
  itemName: { flex: 1, paddingVertical: space.sm },
  qty: { borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6, minWidth: 52, alignItems: 'center' },
  iconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    marginTop: space.md,
    marginBottom: space.sm,
  },
  addBtn: { borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6 },
  legend: { gap: space.md, padding: space.lg, borderRadius: radius.md },
});
