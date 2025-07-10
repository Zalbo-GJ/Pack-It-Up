import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button, Card, Chip, T } from '@/components/ui';
import { useStore } from '@/lib/store';
import { radius, space, type, useColors } from '@/lib/theme';
import type { Trip } from '@/lib/types';

/**
 * "Forgot something?" — log an item you missed on this trip. It's added to a
 * bundle so it's packed next time, and suggested when planning new trips.
 */
export function ForgotCard({ trip }: { trip: Trip }) {
  const c = useColors();
  const { state, logForgotten } = useStore();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const tripBundles = state.bundles.filter((b) => trip.bundleIds.includes(b.id));
  const [bundleId, setBundleId] = useState<string | null>(tripBundles[0]?.id ?? null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  const submit = () => {
    const item = name.trim();
    if (!item) return;
    logForgotten({ name: item, tripName: trip.name, bundleId });
    const bundle = state.bundles.find((b) => b.id === bundleId);
    setConfirmation(
      bundle ? `${item} added to ${bundle.name} for next time.` : `${item} logged — we’ll suggest it on your next trip.`,
    );
    setName('');
    setOpen(false);
  };

  return (
    <Card style={{ gap: space.md }}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: c.secondarySoft }]}>
          <Ionicons name="bulb-outline" size={18} color={c.secondaryInk} />
        </View>
        <View style={{ flex: 1 }}>
          <T variant="heading">Forgot something?</T>
          <T variant="caption" tone="muted">
            Log it and it’ll be packed next time.
          </T>
        </View>
        {!open && <Button title="Log it" variant="secondary" compact onPress={() => {
          setConfirmation(null);
          setOpen(true);
        }} />}
      </View>

      {confirmation && !open && (
        <Animated.View entering={FadeIn} style={styles.confirm}>
          <Ionicons name="checkmark-circle" size={16} color={c.accentInk} />
          <T variant="caption" tone="accent" style={{ flex: 1 }}>
            {confirmation}
          </T>
        </Animated.View>
      )}

      {open && (
        <Animated.View entering={FadeInDown.duration(200)} style={{ gap: space.md }}>
          <View style={[styles.input, { backgroundColor: c.surfaceAlt }]}>
            <TextInput
              value={name}
              onChangeText={setName}
              onSubmitEditing={submit}
              autoFocus
              returnKeyType="done"
              placeholder="What did you forget?"
              placeholderTextColor={c.faint}
              selectionColor={c.primary}
              style={[type.body, { color: c.text, paddingVertical: space.md }]}
            />
          </View>
          <T variant="label" tone="muted">Add it to</T>
          <View style={styles.chips}>
            {state.bundles.map((b) => (
              <Chip key={b.id} label={b.name} emoji={b.emoji} selected={bundleId === b.id} onPress={() => setBundleId(b.id)} />
            ))}
            <Chip label="Don’t add, just log" selected={bundleId === null} onPress={() => setBundleId(null)} />
          </View>
          <View style={styles.actions}>
            <View style={{ flex: 1 }}>
              <Button title="Cancel" variant="secondary" compact onPress={() => setOpen(false)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Save" compact disabled={!name.trim()} onPress={submit} />
            </View>
          </View>
        </Animated.View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  confirm: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  input: { borderRadius: radius.md, paddingHorizontal: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  actions: { flexDirection: 'row', gap: space.md },
});
