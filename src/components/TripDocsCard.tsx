import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Button, Card, Chip, SectionHeader, T } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { useStore } from '@/lib/store';
import { font, radius, space, type, useColors } from '@/lib/theme';
import type { Trip } from '@/lib/types';

const LABELS = ['Flight', 'Hotel', 'Car', 'Train', 'Booking', 'Note'];

/** Booking references and notes for a trip; tap one to copy it. */
export function TripDocsCard({ trip }: { trip: Trip }) {
  const c = useColors();
  const { addTripDoc, removeTripDoc } = useStore();
  const [label, setLabel] = useState(LABELS[0]);
  const [value, setValue] = useState('');
  const [adding, setAdding] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const docs = trip.docs ?? [];

  const add = () => {
    if (!value.trim()) return;
    addTripDoc(trip.id, label, value);
    setValue('');
    setAdding(false);
  };

  const copy = async (id: string, text: string) => {
    await Clipboard.setStringAsync(text);
    haptics.select();
    setCopied(id);
    setTimeout(() => setCopied((c) => (c === id ? null : c)), 1500);
  };

  return (
    <Card style={{ gap: space.sm }}>
      <SectionHeader
        title="Travel documents"
        action={adding ? undefined : 'Add'}
        onAction={adding ? undefined : () => setAdding(true)}
      />
      {docs.length === 0 && !adding && (
        <T variant="caption" tone="muted">
          Keep flight numbers, booking references and confirmation codes here. Tap one to copy it.
        </T>
      )}
      {docs.map((d, i) => (
        <Animated.View
          key={d.id}
          entering={FadeIn.duration(200)}
          exiting={FadeOut.duration(150)}
          layout={LinearTransition.duration(200)}
          style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${d.label}: ${d.value}. Copy`}
            onPress={() => copy(d.id, d.value)}
            style={{ flex: 1 }}
          >
            <T variant="label" tone="muted">
              {d.label}
            </T>
            <T variant="body" style={{ fontFamily: font.semibold }} selectable>
              {d.value}
            </T>
          </Pressable>
          {copied === d.id ? (
            <T variant="caption" tone="accent">
              Copied
            </T>
          ) : (
            <Ionicons name="copy-outline" size={16} color={c.faint} />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${d.label}`}
            hitSlop={8}
            onPress={() => removeTripDoc(trip.id, d.id)}
          >
            <Ionicons name="close" size={18} color={c.faint} />
          </Pressable>
        </Animated.View>
      ))}

      {adding && (
        <Animated.View entering={FadeIn.duration(150)} style={{ gap: space.sm }}>
          <View style={styles.chips}>
            {LABELS.map((l) => (
              <Chip key={l} label={l} selected={label === l} onPress={() => setLabel(l)} />
            ))}
          </View>
          <View style={[styles.input, { backgroundColor: c.surfaceAlt }]}>
            <TextInput
              value={value}
              onChangeText={setValue}
              onSubmitEditing={add}
              autoFocus
              autoCapitalize="characters"
              returnKeyType="done"
              placeholder={label === 'Flight' ? 'e.g. TP 1234' : label === 'Note' ? 'Anything to remember' : 'Reference or code'}
              placeholderTextColor={c.faint}
              selectionColor={c.primary}
              style={[type.body, { color: c.text, paddingVertical: space.md }]}
            />
          </View>
          <View style={styles.actions}>
            <View style={{ flex: 1 }}>
              <Button title="Cancel" variant="secondary" compact onPress={() => setAdding(false)} />
            </View>
            <View style={{ flex: 1 }}>
              <Button title="Save" compact disabled={!value.trim()} onPress={add} />
            </View>
          </View>
        </Animated.View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  input: { borderRadius: radius.md, paddingHorizontal: space.md },
  actions: { flexDirection: 'row', gap: space.md },
});
