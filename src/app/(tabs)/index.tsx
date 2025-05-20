import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import {
  Button,
  Card,
  CardButton,
  CheckRow,
  Chip,
  EmojiBadge,
  EmptyState,
  IconButton,
  ProgressBar,
  ScreenHeader,
  SectionHeader,
  T,
  Tappable,
  type IconName,
} from '@/components/ui';
import { buildChecklist, itemKey, packedProgress } from '@/lib/checklist';
import { countdownLabel, daysBetween, formatDay, formatTime, toDayString, today, tripLength } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { upcomingReminders } from '@/lib/reminders';
import { useStore } from '@/lib/store';
import { font, radius, space, useColors } from '@/lib/theme';
import type { Trip } from '@/lib/types';

const PACK_NEXT_COUNT = 4;

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const openTrip = (trip: Trip) => router.push({ pathname: '/trip/[id]', params: { id: trip.id } });
const newTrip = () => router.push('/trip/edit');

export default function HomeScreen() {
  const { state, createBundle } = useStore();
  const [showPast, setShowPast] = useState(false);

  const sorted = [...state.trips].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const upcoming = sorted.filter((t) => t.endDate >= today());
  const past = sorted.filter((t) => t.endDate < today()).reverse();
  const [next, ...later] = upcoming;

  const newBundle = () => {
    const bundle = createBundle('New bundle', '📦');
    router.push({ pathname: '/bundle/[id]', params: { id: bundle.id, isNew: '1' } });
  };

  const dateLabel = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <ScreenHeader
        subtitle={dateLabel}
        title={greeting()}
        right={<IconButton icon="add" label="Plan a trip" filled onPress={newTrip} />}
      />
      <View style={styles.body}>
        {next ? (
          <>
            <Animated.View entering={FadeInDown.duration(400)}>
              <NextTripCard trip={next} />
            </Animated.View>
            <LastMinuteAlert trip={next} />
            <Animated.View entering={FadeInDown.delay(80).duration(400)}>
              <PackNext trip={next} />
            </Animated.View>
          </>
        ) : (
          <Card>
            <EmptyState
              emoji="🧳"
              title={state.trips.length ? 'No trips coming up' : 'Where to next?'}
              body="Plan a trip, attach your bundles, and we'll remind you to pack before you go."
            />
            <Button title="Plan a trip" icon="airplane" onPress={newTrip} />
          </Card>
        )}

        <Animated.View entering={FadeInDown.delay(140).duration(400)}>
          <TodayCheck />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.quickRow}>
          <QuickAction icon="airplane-outline" label="New trip" onPress={newTrip} />
          <QuickAction icon="cube-outline" label="New bundle" onPress={newBundle} />
          <QuickAction icon="albums-outline" label={`${state.bundles.length} bundles`} onPress={() => router.navigate('/bundles')} />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(260).duration(400)}>
          <Reminders />
        </Animated.View>

        {later.length > 0 && (
          <>
            <SectionHeader title="Also coming up" />
            {later.map((trip) => (
              <Animated.View key={trip.id} layout={LinearTransition.springify()}>
                <TripRow trip={trip} />
              </Animated.View>
            ))}
          </>
        )}

        {past.length > 0 && (
          <>
            <SectionHeader
              title="Past trips"
              action={showPast ? 'Hide' : `Show ${past.length}`}
              onAction={() => {
                haptics.select();
                setShowPast((s) => !s);
              }}
            />
            {showPast &&
              past.map((trip) => (
                <Animated.View key={trip.id} entering={FadeIn}>
                  <TripRow trip={trip} dim />
                </Animated.View>
              ))}
          </>
        )}
      </View>
    </ScrollView>
  );
}
