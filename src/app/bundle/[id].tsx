import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOutLeft, LinearTransition, ZoomIn } from 'react-native-reanimated';

import { Button, Card, Chip, DuskCard, EmptyState, FloatingEmoji, Kicker, ScreenHeader, SectionHeader, Sun, T, Tappable } from '@/components/ui';
import { confirmDestructive } from '@/lib/confirm';
import { goBack } from '@/lib/navigation';
import { haptics } from '@/lib/haptics';
import { MAX_QUANTITY } from '@/lib/checklist';
import { parseQuickAdd } from '@/lib/quickadd';
import { useStore } from '@/lib/store';
import { font, radius, space, type, useColors } from '@/lib/theme';
import type { Item } from '@/lib/types';

const EMOJIS = ['📦', '🪥', '🧼', '👕', '🔌', '🛂', '💊', '🔑', '🏖️', '⛺', '💼', '🏋️', '👶', '🐶', '📷', '🎒', '🧴', '🎮', '📚', '🩱'];

/** "Scale with the trip" options, picked from the amount panel under an item. */
const PER_DAYS: { days: number; label: string }[] = [
  { days: 1, label: '1 a day' },
  { days: 2, label: '1 every 2 days' },
  { days: 3, label: '1 every 3 days' },
  { days: 7, label: '1 a week' },
];

function quantityLabel(item: Item) {
  if (item.perDays === null) return `×${item.count ?? 1}`;
  if (item.perDays === 1) return '1/day';
  if (item.perDays === 7) return '1/wk';
  return `1/${item.perDays}d`;
}

export default function BundleScreen() {
  const c = useColors();
  const { id, isNew } = useLocalSearchParams<{ id: string; isNew?: string }>();
  const { state, updateBundle, deleteBundle, addItems, updateItem, removeItem } = useStore();
  const bundle = state.bundles.find((b) => b.id === id);
  const [draft, setDraft] = useState('');
  // The item whose amount panel is open.
  const [amountFor, setAmountFor] = useState<string | null>(null);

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

  const setFixed = (item: Item, count: number) => {
    haptics.select();
    updateItem(bundle.id, item.id, { perDays: null, count: Math.min(MAX_QUANTITY, Math.max(1, count)) });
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
            <Kicker>{`${bundle.items.length} ${bundle.items.length === 1 ? 'item' : 'items'} · tap the name to rename`}</Kicker>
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
              style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border }}
            >
              <View style={styles.itemRow}>
                <View style={[styles.bullet, { backgroundColor: c.primary }]} />
                <TextInput
                  value={item.name}
                  onChangeText={(name) => updateItem(bundle.id, item.id, { name })}
                  selectionColor={c.primary}
                  style={[type.body, styles.itemName, { color: c.text }]}
                />
                <Tappable
                  accessibilityRole="button"
                  accessibilityLabel={`How many ${item.name}: ${quantityLabel(item)}`}
                  accessibilityState={{ expanded: amountFor === item.id }}
                  scaleTo={0.9}
                  onPress={() => setAmountFor((open) => (open === item.id ? null : item.id))}
                  style={[styles.qty, { backgroundColor: item.perDays !== null || (item.count ?? 1) > 1 ? c.primarySoft : c.surfaceAlt }]}
                >
                  <T
                    variant="caption"
                    tone={item.perDays !== null || (item.count ?? 1) > 1 ? 'primary' : 'muted'}
                    style={{ fontFamily: font.bold, fontSize: 12 }}
                  >
                    {quantityLabel(item)}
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
                  <Ionicons name={item.lastMinute ? 'alarm' : 'alarm-outline'} size={18} color={item.lastMinute ? c.secondaryInk : c.muted} />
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
              </View>
              {amountFor === item.id && (
                <Animated.View entering={FadeInDown.duration(180)} style={[styles.amountPanel, { backgroundColor: c.surfaceAlt }]}>
                  <View style={styles.amountRow}>
                    <T variant="caption" tone="muted" style={{ flex: 1 }}>
                      Pack a set amount
                    </T>
                    <View style={[styles.stepper, { backgroundColor: c.surface }]}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Fewer ${item.name}`}
                        hitSlop={6}
                        onPress={() => setFixed(item, (item.perDays === null ? (item.count ?? 1) : 1) - 1)}
                        style={styles.stepBtn}
                      >
                        <Ionicons name="remove" size={18} color={c.text} />
                      </Pressable>
                      <T variant="body" style={{ fontFamily: font.bold, minWidth: 28, textAlign: 'center' }}>
                        {item.perDays === null ? (item.count ?? 1) : '–'}
                      </T>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`More ${item.name}`}
                        hitSlop={6}
                        onPress={() => setFixed(item, (item.perDays === null ? (item.count ?? 1) : 0) + 1)}
                        style={styles.stepBtn}
                      >
                        <Ionicons name="add" size={18} color={c.text} />
                      </Pressable>
                    </View>
                  </View>
                  <T variant="caption" tone="muted">
                    Or scale with the trip’s length
                  </T>
                  <View style={styles.perDays}>
                    {PER_DAYS.map((o) => (
                      <Chip
                        key={o.days}
                        label={o.label}
                        selected={item.perDays === o.days}
                        onPress={() => updateItem(bundle.id, item.id, { perDays: item.perDays === o.days ? null : o.days })}
                      />
                    ))}
                  </View>
                </Animated.View>
              )}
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
                  <T variant="label" tone="onPrimary">
                    Add
                  </T>
                </Pressable>
              </Animated.View>
            ) : null}
          </View>
        </Card>

        <View style={[styles.legend, { backgroundColor: c.surfaceAlt }]}>
          <Legend
            icon="layers-outline"
            text="Amount — tap to pack a set number, or scale with the trip (1 a day, 1 a week…). You can change it per trip on the checklist."
          />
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
  emojiBtn: {
    width: 52,
    height: 52,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  amountPanel: { borderRadius: radius.md, padding: space.md, gap: space.sm, marginBottom: space.sm },
  amountRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  stepper: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, padding: 2 },
  stepBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  perDays: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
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
