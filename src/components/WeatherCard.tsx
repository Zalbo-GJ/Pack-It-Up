import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { Button, Card, T } from '@/components/ui';
import { buildChecklist, itemKey } from '@/lib/checklist';
import { addDays, formatDay, parseDay, today } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { useStore } from '@/lib/store';
import { font, radius, space, useColors } from '@/lib/theme';
import type { Trip } from '@/lib/types';
import {
  describeWeather,
  fetchForecast,
  unitFor,
  FORECAST_DAYS,
  weatherSuggestions,
  type Forecast,
} from '@/lib/weather';

type Load = { status: 'loading' } | { status: 'error' } | { status: 'ready'; forecast: Forecast };

/** Forecast for the trip's destination, with one-tap packing suggestions. */
export function WeatherCard({ trip }: { trip: Trip }) {
  const c = useColors();
  const { state, addTripExtra } = useStore();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const dest = trip.destination;
  const unit = unitFor(state.profile.tempUnit);

  // Forecasts only reach so far: fetch the part of the trip that's in range.
  const lastForecastDay = addDays(today(), FORECAST_DAYS - 1);
  const from = trip.startDate > today() ? trip.startDate : today();
  const to = trip.endDate < lastForecastDay ? trip.endDate : lastForecastDay;
  const inRange = from <= to;

  useEffect(() => {
    if (!dest || !inRange) return;
    const controller = new AbortController();
    fetchForecast(dest, from, to, unit, controller.signal)
      .then((forecast) => setLoad({ status: 'ready', forecast }))
      .catch((e: unknown) => {
        if ((e as Error).name !== 'AbortError') setLoad({ status: 'error' });
      });
    return () => controller.abort();
  }, [dest, from, to, unit, inRange, attempt]);

  if (trip.endDate < today()) return null;

  const editTrip = () => router.push({ pathname: '/trip/edit', params: { id: trip.id } });

  if (!dest) {
    return (
      <Pressable accessibilityRole="button" onPress={editTrip}>
        <Card style={styles.prompt}>
          <Ionicons name="partly-sunny-outline" size={22} color={c.muted} />
          <View style={{ flex: 1 }}>
            <T variant="heading">Get weather tips</T>
            <T variant="caption" tone="muted">
              Add a destination and we’ll suggest what to pack for the forecast.
            </T>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.faint} />
        </Card>
      </Pressable>
    );
  }

  const packedKeys = new Set(buildChecklist(trip, state.bundles).map((e) => e.key));

  return (
    <Card style={{ gap: space.md }}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <T variant="section" style={{ fontSize: 18, lineHeight: 23 }}>
            Weather in {dest.name}
          </T>
          <T variant="caption" tone="muted">
            {inRange ? `${formatDay(from)} → ${formatDay(to)}` : `Forecast opens ${formatDay(addDays(trip.startDate, -(FORECAST_DAYS - 1)))}`}
          </T>
        </View>
        {inRange && load.status === 'loading' && <ActivityIndicator size="small" color={c.muted} />}
      </View>

      {!inRange ? (
        <T variant="caption" tone="muted">
          Forecasts reach about two weeks ahead. Check back closer to your trip for packing tips.
        </T>
      ) : load.status === 'error' ? (
        <View style={{ gap: space.sm }}>
          <T variant="caption" tone="muted">
            Couldn’t load the forecast. Check your connection.
          </T>
          <Button
            title="Try again"
            variant="secondary"
            compact
            icon="refresh"
            onPress={() => {
              setLoad({ status: 'loading' });
              setAttempt((a) => a + 1);
            }}
          />
        </View>
      ) : load.status === 'ready' ? (
        <Animated.View entering={FadeIn.duration(200)} style={{ gap: space.md }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
            {load.forecast.days.map((d) => {
              const w = describeWeather(d.code);
              return (
                <View
                  key={d.date}
                  accessible
                  accessibilityLabel={`${formatDay(d.date)}: ${w.label}, high ${d.max}, low ${d.min}, ${d.rain}% chance of rain`}
                  style={[styles.day, { backgroundColor: c.surfaceAlt }]}
                >
                  <T variant="label" tone="muted" style={{ fontSize: 9 }}>
                    {parseDay(d.date).toLocaleDateString(undefined, { weekday: 'short' })}
                  </T>
                  <Text style={{ fontSize: 22 }}>{w.emoji}</Text>
                  <T variant="caption" style={{ fontFamily: font.bold }}>
                    {d.max}°
                  </T>
                  <T variant="caption" tone="muted">
                    {d.min}°
                  </T>
                  {d.rain >= 30 && (
                    <T variant="caption" tone="secondary" style={{ fontSize: 11 }}>
                      {d.rain}%
                    </T>
                  )}
                </View>
              );
            })}
          </ScrollView>

          <Suggestions
            items={weatherSuggestions(load.forecast)}
            packedKeys={packedKeys}
            onAdd={(name) => addTripExtra(trip.id, name)}
          />
        </Animated.View>
      ) : null}
    </Card>
  );
}

function Suggestions({
  items,
  packedKeys,
  onAdd,
}: {
  items: { item: string; reason: string }[];
  packedKeys: Set<string>;
  onAdd: (name: string) => void;
}) {
  const c = useColors();
  if (items.length === 0) {
    return (
      <T variant="caption" tone="muted">
        Mild and dry — nothing extra to pack for the weather.
      </T>
    );
  }
  return (
    <View>
      <T variant="label" tone="muted" style={{ marginBottom: space.xs }}>
        Suggested for this weather
      </T>
      {items.map((s, i) => {
        const added = packedKeys.has(itemKey(s.item));
        return (
          <View key={s.item} style={[styles.suggestion, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <T variant="body">{s.item}</T>
              <T variant="caption" tone="muted">
                {s.reason}
              </T>
            </View>
            {added ? (
              <View style={styles.added}>
                <Ionicons name="checkmark" size={15} color={c.accentInk} />
                <T variant="caption" tone="accent" style={{ fontFamily: font.semibold }}>
                  On your list
                </T>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Add ${s.item} to this trip`}
                hitSlop={6}
                onPress={() => {
                  haptics.select();
                  onAdd(s.item);
                }}
                style={[styles.addBtn, { backgroundColor: c.ink }]}
              >
                <Ionicons name="add" size={15} color={c.onInk} />
                <T variant="caption" style={{ color: c.onInk, fontFamily: font.semibold }}>
                  Add
                </T>
              </Pressable>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  prompt: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  days: { gap: space.sm },
  day: { width: 62, alignItems: 'center', gap: 2, paddingVertical: space.md, borderRadius: radius.md },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  added: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: radius.pill, paddingVertical: 7, paddingHorizontal: 12 },
});
