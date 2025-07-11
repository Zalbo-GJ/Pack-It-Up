import Ionicons from '@expo/vector-icons/Ionicons';
import * as Calendar from 'expo-calendar/legacy';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Button, Card, EmptyState, ScreenHeader, T } from '@/components/ui';
import { findTripCandidates, type CalendarEvent, type TripCandidate } from '@/lib/calendarImport';
import { formatDay, tripLength } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { font, radius, space, useColors } from '@/lib/theme';

/** How far ahead to look for trips. */
const LOOKAHEAD_DAYS = 180;

type Status = 'loading' | 'denied' | 'error' | 'ready' | 'unsupported';

async function loadEvents(): Promise<CalendarEvent[]> {
  const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const from = new Date();
  const to = new Date();
  to.setDate(to.getDate() + LOOKAHEAD_DAYS);
  const events = await Calendar.getEventsAsync(
    calendars.map((cal) => cal.id),
    from,
    to,
  );
  return events.map((e) => ({
    id: e.id,
    title: e.title ?? '',
    start: new Date(e.startDate),
    end: new Date(e.endDate),
    allDay: !!e.allDay,
    location: e.location,
  }));
}

/** Looks through your calendar for upcoming trips and offers to plan them. */
export default function CalendarImportScreen() {
  const { state } = useStore();
  const [status, setStatus] = useState<Status>(Platform.OS === 'web' ? 'unsupported' : 'loading');
  const [candidates, setCandidates] = useState<TripCandidate[]>([]);

  const scan = useCallback(async () => {
    if (Platform.OS === 'web') return;
    setStatus('loading');
    try {
      const { granted } = await Calendar.requestCalendarPermissionsAsync();
      if (!granted) {
        setStatus('denied');
        return;
      }
      setCandidates(findTripCandidates(await loadEvents(), state.trips));
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [state.trips]);

  useEffect(() => {
    // Scanning reads the calendar (an external system) once the screen opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    scan();
  }, [scan]);

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <ScreenHeader back="back" subtitle={`Next ${LOOKAHEAD_DAYS / 30} months`} title="From your calendar" />
      <View style={styles.body}>
        {status === 'loading' && (
          <View style={styles.center}>
            <ActivityIndicator />
            <T variant="caption" tone="muted">
              Looking for trips…
            </T>
          </View>
        )}
        {status === 'unsupported' && (
          <EmptyState emoji="📅" title="Works on your phone" body="Calendar import reads the calendar on your iPhone or Android phone." />
        )}
        {status === 'denied' && (
          <Card style={{ gap: space.md }}>
            <T variant="heading">Calendar access is off</T>
            <T variant="caption" tone="muted">
              Pack It Up only reads event titles and dates to spot trips. Turn on calendar access in Settings to use this.
            </T>
            <Button title="Open Settings" variant="secondary" icon="settings-outline" onPress={() => Linking.openSettings()} />
          </Card>
        )}
        {status === 'error' && (
          <Card style={{ gap: space.md }}>
            <T variant="caption" tone="muted">
              Couldn’t read your calendar.
            </T>
            <Button title="Try again" variant="secondary" icon="refresh" onPress={scan} />
          </Card>
        )}
        {status === 'ready' && candidates.length === 0 && (
          <EmptyState
            emoji="🗓️"
            title="No new trips found"
            body="We look for flights, hotels, trips and holidays, and for all-day events that span several days."
          />
        )}
        {status === 'ready' &&
          candidates.map((cand, i) => (
            <Animated.View key={cand.eventId} entering={FadeInDown.delay(i * 50).duration(350)}>
              <CandidateCard candidate={cand} />
            </Animated.View>
          ))}
      </View>
    </ScrollView>
  );
}
