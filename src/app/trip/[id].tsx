import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, ZoomIn } from 'react-native-reanimated';

import { Confetti } from '@/components/Confetti';
import { ForgotCard } from '@/components/ForgotCard';
import { FinishedBanner, ReturnTrip } from '@/components/ReturnTrip';
import { TripDocsCard } from '@/components/TripDocsCard';
import { WeatherCard } from '@/components/WeatherCard';
import {
  Button,
  Card,
  CheckRow,
  DuskCard,
  EmojiBadge,
  EmptyState,
  IconButton,
  Kicker,
  ProgressBar,
  ScreenHeader,
  Segment,
  Sun,
  SunValue,
  T,
} from '@/components/ui';
import { buildChecklist, EXTRAS_ID, EXTRAS_LABEL, itemKey, type ChecklistEntry } from '@/lib/checklist';
import { confirmDestructive } from '@/lib/confirm';
import { goBack } from '@/lib/navigation';
import { countdownLabel, formatDay, today, tripLength } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { passportWarning } from '@/lib/passport';
import { canGoHome } from '@/lib/returnTrip';
import { useStore } from '@/lib/store';
import { space, tileTint, useColors } from '@/lib/theme';

type Group = { id: string; title: string; emoji: string; entries: ChecklistEntry[] };

export default function TripChecklistScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, togglePacked, resetPacked, deleteTrip, toggleNeedToBuy, setTripQuantity } = useStore();
  const trip = state.trips.find((t) => t.id === id);
  const [hidePacked, setHidePacked] = useState(false);
  // Once the trip has started, open on the "coming home" repack list.
  const [mode, setMode] = useState<'going' | 'home'>(() => (trip && canGoHome(trip) ? 'home' : 'going'));
  const [burst, setBurst] = useState(0);

  const entries = trip ? buildChecklist(trip, state.bundles) : [];
  const done = trip ? entries.filter((e) => trip.packed[e.key]).length : 0;
  const complete = entries.length > 0 && done === entries.length;

  // Celebrate the moment the last item gets ticked (not when opening a finished list).
  const wasComplete = useRef(complete);
  useEffect(() => {
    if (complete && !wasComplete.current) {
      haptics.success();
      setBurst((b) => b + 1);
    }
    wasComplete.current = complete;
  }, [complete]);

  if (!trip) {
    return (
      <View style={{ flex: 1 }}>
        <ScreenHeader back="back" title="Not found" />
        <EmptyState emoji="🤷" title="Trip not found" body="It may have been deleted." />
      </View>
    );
  }

  // One group per bundle, plus last-minute items gathered at the end.
  const groups: Group[] = [];
  for (const bundleId of trip.bundleIds) {
    const bundle = state.bundles.find((b) => b.id === bundleId);
    if (!bundle) continue;
    const items = entries.filter((e) => e.bundleId === bundleId && !e.lastMinute);
    if (items.length) groups.push({ id: bundle.id, title: bundle.name, emoji: bundle.emoji, entries: items });
  }
  const extras = entries.filter((e) => e.bundleId === EXTRAS_ID && !e.lastMinute);
  if (extras.length) groups.push({ id: EXTRAS_ID, title: EXTRAS_LABEL, emoji: '✨', entries: extras });
  const lastMinute = entries.filter((e) => e.lastMinute);
  if (lastMinute.length) {
    groups.push({ id: 'last-minute', title: 'Right before you leave', emoji: '⏰', entries: lastMinute });
  }

  const started = trip.startDate <= today();
  const passport = passportWarning(state.profile.passportExpiry, trip);

  const buying = new Set(state.shopping.filter((s) => s.tripId === trip.id).map((s) => itemKey(s.name)));

  const onDelete = () =>
    confirmDestructive(`Delete “${trip.name}”?`, 'Its reminders will be cancelled.', () => {
      deleteTrip(trip.id);
      goBack();
    });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ScreenHeader
          back="back"
          subtitle={`${tripLength(trip.startDate, trip.endDate)} days · ${
            trip.finishedOn ? 'finished' : started ? 'underway' : `leaving ${countdownLabel(trip.startDate)}`
          }`}
          title={trip.name}
          right={
            <IconButton
              icon="create-outline"
              label="Edit trip"
              onPress={() => router.push({ pathname: '/trip/edit', params: { id: trip.id } })}
            />
          }
        />

        <View style={styles.body}>
          {trip.finishedOn && <FinishedBanner trip={trip} />}

          {passport && !trip.finishedOn && (
            <Card style={[styles.warning, { backgroundColor: c.secondarySoft, borderColor: c.secondarySoft }]}>
              <Ionicons name="alert-circle" size={20} color={c.secondaryInk} />
              <T variant="caption" style={{ flex: 1, color: c.text }}>
                {passport.message}
              </T>
            </Card>
          )}

          {(started || trip.finishedOn) && (
            <Segment
              options={['Packing', 'Coming home']}
              value={mode === 'home' ? 1 : 0}
              onChange={(i) => setMode(i === 1 ? 'home' : 'going')}
            />
          )}

          {mode === 'home' ? (
            <ReturnTrip trip={trip} />
          ) : (
            <>
              <Animated.View entering={FadeInDown.duration(400)}>
                <DuskCard>
                  <View style={styles.summary}>
                    <View style={{ flex: 1, gap: space.xs }}>
                      <Kicker>{complete ? 'Ready to go' : 'Packing'}</Kicker>
                      <T variant="title" tone="duskInk">
                        {complete ? 'All packed' : `${entries.length - done} to go`}
                      </T>
                      <T variant="caption" tone="duskMuted">
                        {formatDay(trip.startDate)} → {formatDay(trip.endDate)}
                      </T>
                      <T variant="caption" tone="duskMuted">
                        {done} of {entries.length} items · {groups.length} groups
                      </T>
                    </View>
                    <Sun>
                      <SunValue
                        value={entries.length ? Math.round((done / entries.length) * 100) : 0}
                        label="% packed"
                      />
                    </Sun>
                  </View>
                  <ProgressBar
                    done={done}
                    total={entries.length}
                    height={8}
                    trackColor={c.duskTrack}
                    fillColor={complete ? c.duskGold : c.duskSun}
                  />
                </DuskCard>
              </Animated.View>

              <WeatherCard trip={trip} />

              {entries.length === 0 ? (
                <EmptyState emoji="📭" title="Nothing to pack" body="The bundles on this trip have no items yet." />
              ) : (
                <>
                  <Segment
                    options={['All items', 'Still to pack']}
                    value={hidePacked ? 1 : 0}
                    onChange={(i) => setHidePacked(i === 1)}
                  />

                  {groups.map((group, gi) => {
                    const visible = hidePacked ? group.entries.filter((e) => !trip.packed[e.key]) : group.entries;
                    const groupDone = group.entries.filter((e) => trip.packed[e.key]).length;
                    const groupComplete = groupDone === group.entries.length;
                    return (
                      <Animated.View
                        key={group.id}
                        entering={FadeInDown.delay(80 + gi * 60).duration(400)}
                        layout={LinearTransition.springify().damping(18)}
                      >
                        <Card style={{ gap: space.md, paddingBottom: space.xs }}>
                          <View style={styles.groupHeader}>
                            <EmojiBadge
                              emoji={group.emoji}
                              size={44}
                              bg={group.id === 'last-minute' ? c.secondarySoft : tileTint(c, gi)[0]}
                            />
                            <View style={{ flex: 1 }}>
                              <T variant="section" style={{ fontSize: 18, lineHeight: 23 }}>
                                {group.title}
                              </T>
                              <T variant="caption" tone="muted">
                                {groupDone} of {group.entries.length} packed
                              </T>
                            </View>
                            {groupComplete && (
                              <Animated.View entering={ZoomIn.springify()}>
                                <Ionicons name="checkmark-circle" size={26} color={c.accent} />
                              </Animated.View>
                            )}
                          </View>
                          <ProgressBar done={groupDone} total={group.entries.length} />
                          <View>
                            {visible.map((e, i) => (
                              <Animated.View
                                key={e.key}
                                entering={FadeIn.duration(200)}
                                exiting={FadeOut.duration(200)}
                                layout={LinearTransition.duration(220)}
                              >
                                <CheckRow
                                  label={e.name}
                                  detail={
                                    buying.has(e.key)
                                      ? 'On your shopping list'
                                      : e.sources.length > 1
                                        ? `Also in ${e.sources.slice(1).join(', ')}`
                                        : undefined
                                  }
                                  quantity={e.quantity}
                                  onQuantity={(q) => setTripQuantity(trip.id, e.key, q === e.defaultQuantity ? null : q)}
                                  checked={!!trip.packed[e.key]}
                                  onToggle={() => togglePacked(trip.id, e.key)}
                                  last={i === visible.length - 1}
                                  buying={buying.has(e.key)}
                                  onBuy={() => toggleNeedToBuy(trip.id, e.name)}
                                />
                              </Animated.View>
                            ))}
                            {visible.length === 0 && (
                              <T variant="caption" tone="accent" style={{ paddingVertical: space.md }}>
                                ✓ Everything here is packed
                              </T>
                            )}
                          </View>
                        </Card>
                      </Animated.View>
                    );
                  })}
                </>
              )}
            </>
          )}

          <TripDocsCard trip={trip} />

          <ForgotCard trip={trip} />

          <View style={{ gap: space.md, marginTop: space.md }}>
            {done > 0 && (
              <Button title="Unpack all for the trip home" variant="secondary" icon="refresh" onPress={() => resetPacked(trip.id)} />
            )}
            <Button title="Delete trip" variant="danger" icon="trash-outline" onPress={onDelete} />
          </View>
        </View>
      </ScrollView>
      <Confetti burst={burst} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 64 },
  body: { paddingHorizontal: space.xl, gap: space.lg },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.xl },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  warning: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});
