import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Card, CheckBox, SectionHeader, T } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { parseQuickAdd } from '@/lib/quickadd';
import { useStore } from '@/lib/store';
import { radius, space, type, useColors } from '@/lib/theme';

/** Things to buy before leaving — fed by the cart button on checklist items. */
export function ShoppingCard() {
  const c = useColors();
  const { state, addShopping, toggleShopping, removeShopping, clearBought } = useStore();
  const [draft, setDraft] = useState('');
  const items = state.shopping;
  const bought = items.filter((i) => i.bought).length;
  const tripName = (id: string | null) => state.trips.find((t) => t.id === id)?.name;

  return (
    <Card style={{ gap: space.sm }}>
      <SectionHeader
        title="Shopping list"
        action={bought > 0 ? `Clear ${bought} bought` : undefined}
        onAction={bought > 0 ? () => clearBought() : undefined}
      />
      {items.length === 0 && (
        <T variant="caption" tone="muted">
          Tap the cart on any checklist item, or add something here.
        </T>
      )}
      {items.map((item, i) => (
        <Animated.View
          key={item.id}
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          layout={LinearTransition.duration(200)}
          style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}
        >
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.bought }}
            accessibilityLabel={item.name}
            onPress={() => {
              haptics.select();
              toggleShopping(item.id);
            }}
            style={styles.rowMain}
          >
            <CheckBox checked={item.bought} size={22} />
            <View style={{ flex: 1 }}>
              <T variant="body" tone={item.bought ? 'faint' : 'text'} style={item.bought && { textDecorationLine: 'line-through' }}>
                {item.name}
              </T>
              {tripName(item.tripId) ? (
                <T variant="caption" tone="muted">
                  For {tripName(item.tripId)}
                </T>
              ) : null}
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`} hitSlop={8} onPress={() => removeShopping(item.id)}>
            <Ionicons name="close" size={18} color={c.faint} />
          </Pressable>
        </Animated.View>
      ))}
      <View style={[styles.add, { backgroundColor: c.surfaceAlt }]}>
        <Ionicons name="add" size={18} color={c.primaryInk} />
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={(e) => {
            parseQuickAdd(e.nativeEvent.text).forEach((n) => addShopping(n, null));
            setDraft('');
          }}
          submitBehavior="submit"
          blurOnSubmit={false}
          returnKeyType="done"
          placeholder="Add to shopping list…"
          placeholderTextColor={c.faint}
          selectionColor={c.primary}
          style={[type.body, { flex: 1, color: c.text, paddingVertical: space.md }]}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  add: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderRadius: radius.md, paddingHorizontal: space.md, marginTop: space.xs },
});
