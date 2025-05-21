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

/**
 * The trip you're packing for right now, drawn as a little sunset: a dusk
 * card with the countdown inside an orange sun and a coral halo behind it.
 * Solid colors only.
 */
function NextTripCard({ trip }: { trip: Trip }) {
  const c = useColors();
  const { state } = useStore();
  const { done, total } = packedProgress(trip, state.bundles);
  const daysLeft = daysBetween(today(), trip.startDate);
  const complete = total > 0 && done === total;

  return (
    <Tappable onPress={() => openTrip(trip)} scaleTo={0.98} style={[styles.hero, { backgroundColor: c.dusk }]}>
      <View style={styles.heroTop}>
        <View style={{ flex: 1, gap: space.xs }}>
          <View style={styles.kicker}>
            <View style={[styles.kickerDot, { backgroundColor: c.accent }]} />
            <T variant="label" style={{ color: c.accent }}>
              {complete ? 'Next trip · ready' : 'Next trip'}
            </T>
          </View>
          <T variant="title" style={{ color: c.duskInk, fontSize: 26, lineHeight: 32 }} numberOfLines={2}>
            {trip.name}
          </T>
          <T variant="caption" style={{ color: c.duskMuted }}>
            {formatDay(trip.startDate)} → {formatDay(trip.endDate)}
          </T>
          <T variant="caption" style={{ color: c.duskMuted }}>
            {tripLength(trip.startDate, trip.endDate)} days · {trip.bundleIds.length} bundles
          </T>
        </View>

        <View style={styles.sunWrap} pointerEvents="none">
          <View style={[styles.halo, styles.haloOuter, { backgroundColor: c.secondary }]} />
          <View style={[styles.halo, styles.haloInner, { backgroundColor: c.secondary }]} />
          <View style={[styles.sun, { backgroundColor: c.primary }]}>
            {daysLeft > 0 ? (
              <>
                <T variant="metric" style={{ color: c.dusk, fontSize: 34, lineHeight: 36 }}>
                  {daysLeft}
                </T>
                <T variant="label" style={{ color: c.dusk, fontSize: 10 }}>
                  {daysLeft === 1 ? 'day' : 'days'}
                </T>
              </>
            ) : (
              <T variant="label" style={{ color: c.dusk, textAlign: 'center' }}>
                {daysLeft === 0 ? 'Today' : 'On trip'}
              </T>
            )}
          </View>
        </View>
      </View>

      <View style={{ gap: space.md }}>
        <ProgressBar
          done={done}
          total={total}
          height={8}
          trackColor={c.duskTrack}
          fillColor={complete ? c.accent : c.primary}
        />
        <View style={styles.heroBottom}>
          <T variant="caption" style={{ color: c.duskInk, fontFamily: font.semibold }}>
            {complete ? 'Everything packed ✓' : `${done} of ${total} packed`}
          </T>
          <View style={[styles.heroCta, { backgroundColor: c.primary }]}>
            <T variant="caption" style={{ color: c.onPrimary, fontFamily: font.bold }}>
              Open checklist
            </T>
            <Ionicons name="arrow-forward" size={15} color={c.onPrimary} />
          </View>
        </View>
      </View>
    </Tappable>
  );
}

/** Shown from the day before departure while daily-use items are still unpacked. */
function LastMinuteAlert({ trip }: { trip: Trip }) {
  const c = useColors();
  const { state } = useStore();
  if (daysBetween(today(), trip.startDate) > 1) return null;
  const pending = buildChecklist(trip, state.bundles).filter((e) => e.lastMinute && !trip.packed[e.key]);
  if (pending.length === 0) return null;

  return (
    <Animated.View entering={FadeInDown} style={[styles.alert, { backgroundColor: c.secondarySoft }]}>
      <View style={[styles.alertIcon, { backgroundColor: c.secondary }]}>
        <Ionicons name="alarm" size={18} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1 }}>
        <T variant="heading" tone="secondary" style={{ fontSize: 15 }}>
          Don’t forget before you leave
        </T>
        <T variant="caption" tone="text">
          {pending.map((e) => e.name).join(', ')}
        </T>
      </View>
    </Animated.View>
  );
}

/** The next few unpacked items — tick them off without opening the trip. */
function PackNext({ trip }: { trip: Trip }) {
  const c = useColors();
  const { state, togglePacked } = useStore();
  const entries = buildChecklist(trip, state.bundles);
  const remaining = entries
    .filter((e) => !trip.packed[e.key])
    .sort((a, b) => Number(a.lastMinute) - Number(b.lastMinute));
  const shown = remaining.slice(0, PACK_NEXT_COUNT);

  return (
    <Card style={{ paddingVertical: space.sm }}>
      <SectionHeader
        title="Pack next"
        action={remaining.length > PACK_NEXT_COUNT ? `All ${remaining.length}` : 'Checklist'}
        onAction={() => openTrip(trip)}
      />
      {shown.length === 0 ? (
        <View style={styles.allDone}>
          <Ionicons name="checkmark-circle" size={22} color={c.accentInk} />
          <T variant="body" tone="accent">
            All packed — enjoy the trip!
          </T>
        </View>
      ) : (
        <View style={{ marginTop: space.xs }}>
          {shown.map((e, i) => (
            <Animated.View
              key={e.key}
              entering={FadeIn.duration(250)}
              exiting={FadeOut.duration(150)}
              layout={LinearTransition.duration(220)}
            >
              <CheckRow
                label={e.name}
                detail={e.lastMinute ? 'Pack right before you leave' : e.sources[0]}
                badge={e.quantity > 1 ? `×${e.quantity}` : undefined}
                checked={false}
                onToggle={() => togglePacked(trip.id, e.key)}
                last={i === shown.length - 1}
              />
            </Animated.View>
          ))}
        </View>
      )}
    </Card>
  );
}

/** Today's "before you head out" items as tap-to-tick chips. */
function TodayCheck() {
  const c = useColors();
  const { state, toggleDailyChecked } = useStore();
  const { daily } = state;
  const bundle = state.bundles.find((b) => b.id === daily.bundleId);
  if (!bundle || bundle.items.length === 0) return null;

  const checked = daily.checkedOn === today() ? daily.checked : {};
  const done = bundle.items.filter((i) => checked[itemKey(i.name)]).length;

  return (
    <Card style={{ gap: space.md }}>
      <View style={styles.todayHead}>
        <EmojiBadge emoji={bundle.emoji} size={40} />
        <View style={{ flex: 1 }}>
          <T variant="heading">Before you head out</T>
          <T variant="caption" tone="muted">
            {done === bundle.items.length ? 'All set for today ✓' : `${done} of ${bundle.items.length} today`}
          </T>
        </View>
        <Pressable hitSlop={8} onPress={() => router.navigate('/daily')}>
          <Ionicons name="settings-outline" size={20} color={c.muted} />
        </Pressable>
      </View>
      <ProgressBar done={done} total={bundle.items.length} height={6} />
      <View style={styles.chips}>
        {bundle.items.map((item) => (
          <Chip
            key={item.id}
            label={item.name}
            selected={!!checked[itemKey(item.name)]}
            onPress={() => toggleDailyChecked(itemKey(item.name))}
          />
        ))}
      </View>
    </Card>
  );
}

function QuickAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const c = useColors();
  return (
    <CardButton accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.quick}>
      <View style={[styles.quickIcon, { backgroundColor: c.primarySoft }]}>
        <Ionicons name={icon} size={20} color={c.primaryInk} />
      </View>
      <T variant="caption" style={{ fontFamily: font.semibold }} numberOfLines={1}>
        {label}
      </T>
    </CardButton>
  );
}

function Reminders() {
  const c = useColors();
  const { state } = useStore();
  const list = upcomingReminders(state, 3);

  return (
    <Card style={{ gap: space.sm }}>
      <SectionHeader title="Upcoming reminders" />
      {list.length === 0 ? (
        <T variant="caption" tone="muted">
          Nothing scheduled. Turn on reminders when you plan a trip, or set a daily check.
        </T>
      ) : (
        list.map((r) => (
          <Pressable
            key={r.key}
            disabled={!r.tripId}
            onPress={() => r.tripId && router.push({ pathname: '/trip/[id]', params: { id: r.tripId } })}
            style={styles.reminder}
          >
            <View style={[styles.reminderIcon, { backgroundColor: c.secondarySoft }]}>
              <Ionicons name={r.kind === 'daily' ? 'sunny-outline' : 'notifications-outline'} size={16} color={c.secondaryInk} />
            </View>
            <View style={{ flex: 1 }}>
              <T variant="body" style={{ fontSize: 15 }} numberOfLines={1}>
                {r.title}
              </T>
              <T variant="caption" tone="muted">
                {formatDay(toDayString(r.at))} · {formatTime(r.at.getHours(), r.at.getMinutes())}
              </T>
            </View>
          </Pressable>
        ))
      )}
    </Card>
  );
}

function TripRow({ trip, dim }: { trip: Trip; dim?: boolean }) {
  const c = useColors();
  const { state } = useStore();
  const { done, total } = packedProgress(trip, state.bundles);
  const emoji = state.bundles.find((b) => b.id === trip.bundleIds[0])?.emoji ?? '🧳';

  return (
    <CardButton onPress={() => openTrip(trip)} style={[styles.row, dim && { opacity: 0.6 }]}>
      <EmojiBadge emoji={emoji} size={44} />
      <View style={{ flex: 1, gap: 6 }}>
        <View style={styles.rowTop}>
          <T variant="heading" numberOfLines={1} style={{ flex: 1 }}>
            {trip.name}
          </T>
          <T variant="caption" tone="primary" style={{ fontFamily: font.semibold }}>
            {dim ? formatDay(trip.startDate) : countdownLabel(trip.startDate)}
          </T>
        </View>
        <ProgressBar done={done} total={total} height={6} />
        <T variant="caption" tone="muted">
          {done}/{total} packed · {trip.bundleIds.length} bundles
        </T>
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.faint} />
    </CardButton>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 48 },
  body: { paddingHorizontal: space.xl, gap: space.lg },
  hero: { borderRadius: radius.xl, padding: space.xl, gap: space.xl, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  kicker: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kickerDot: { width: 6, height: 6, borderRadius: 3 },
  sunWrap: { width: 92, height: 92, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', borderRadius: 999 },
  haloOuter: { width: 168, height: 168, opacity: 0.12 },
  haloInner: { width: 124, height: 124, opacity: 0.28 },
  sun: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  heroBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: radius.pill,
    paddingVertical: space.sm,
    paddingHorizontal: 14,
  },
  alert: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.lg, alignItems: 'center' },
  alertIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  allDone: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.lg },
  todayHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  quickRow: { flexDirection: 'row', gap: space.md },
  quick: { flex: 1, alignItems: 'center', gap: space.sm, paddingVertical: space.lg, paddingHorizontal: space.sm },
  quickIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 6 },
  reminderIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
});
