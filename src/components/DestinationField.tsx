import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { T } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { elevated, radius, space, type, useColors } from '@/lib/theme';
import type { Destination } from '@/lib/types';
import { searchPlaces, type Place } from '@/lib/weather';

/** City search (Open-Meteo geocoding). Shows the chosen place once picked. */
export function DestinationField({
  value,
  onChange,
}: {
  value?: Destination;
  onChange: (d: Destination | undefined) => void;
}) {
  const c = useColors();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'empty'>('idle');

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const controller = new AbortController();
    // Wait for a pause in typing before hitting the network.
    const timer = setTimeout(() => {
      setStatus('loading');
      searchPlaces(q, controller.signal)
        .then((places) => {
          setResults(places);
          setStatus(places.length ? 'idle' : 'empty');
        })
        .catch((e: unknown) => {
          if ((e as Error).name !== 'AbortError') setStatus('error');
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const onQueryChange = (text: string) => {
    setQuery(text);
    if (text.trim().length < 2) {
      setResults([]);
      setStatus('idle');
    }
  };

  if (value) {
    return (
      <View style={[styles.picked, elevated(c)]}>
        <View style={[styles.pin, { backgroundColor: c.secondarySoft }]}>
          <Ionicons name="location" size={18} color={c.secondaryInk} />
        </View>
        <View style={{ flex: 1 }}>
          <T variant="heading">{value.name}</T>
          {value.detail ? (
            <T variant="caption" tone="muted">
              {value.detail}
            </T>
          ) : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change destination"
          hitSlop={8}
          onPress={() => {
            haptics.select();
            setQuery('');
            setResults([]);
            onChange(undefined);
          }}
        >
          <T variant="caption" tone="muted" style={{ textDecorationLine: 'underline' }}>
            Change
          </T>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={{ gap: space.sm }}>
      <View style={[styles.search, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search" size={18} color={c.faint} />
        <TextInput
          value={query}
          onChangeText={onQueryChange}
          placeholder="Search a city — optional, for weather tips"
          placeholderTextColor={c.faint}
          selectionColor={c.primary}
          autoCorrect={false}
          returnKeyType="search"
          style={[type.body, styles.input, { color: c.text }]}
        />
        {status === 'loading' && <ActivityIndicator size="small" color={c.muted} />}
      </View>

      {status === 'error' && (
        <T variant="caption" tone="muted">
          Couldn’t reach the city search. Check your connection and try again.
        </T>
      )}
      {status === 'empty' && (
        <T variant="caption" tone="muted">
          No places match “{query.trim()}”.
        </T>
      )}

      {results.length > 0 && (
        <Animated.View entering={FadeIn.duration(150)} style={[styles.results, elevated(c)]}>
          {results.map((p, i) => (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityLabel={`${p.name}, ${p.detail}`}
              onPress={() => {
                haptics.select();
                onChange({ name: p.name, detail: p.detail, latitude: p.latitude, longitude: p.longitude });
              }}
              style={({ pressed }) => [
                styles.result,
                i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border },
                pressed && { backgroundColor: c.surfaceAlt },
              ]}
            >
              <Ionicons name="location-outline" size={16} color={c.muted} />
              <View style={{ flex: 1 }}>
                <T variant="body">{p.name}</T>
                <T variant="caption" tone="muted">
                  {p.detail}
                </T>
              </View>
            </Pressable>
          ))}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  picked: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.lg, padding: space.lg },
  pin: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
  },
  input: { flex: 1, paddingVertical: space.md },
  results: { borderRadius: radius.lg, overflow: 'hidden' },
  result: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
});
