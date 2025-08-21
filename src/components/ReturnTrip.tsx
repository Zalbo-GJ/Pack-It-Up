import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { Button, Card, CheckRow, Chip, DuskCard, EmojiBadge, Kicker, ProgressBar, Sun, SunValue, T } from '@/components/ui';
import { buildChecklist, type ChecklistEntry } from '@/lib/checklist';
import { formatDay } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { returnChecklist } from '@/lib/returnTrip';
import { useStore } from '@/lib/store';
import { radius, space, useColors } from '@/lib/theme';
import type { Trip } from '@/lib/types';

/**
 * "Coming home" view: repack for the trip home with the things people leave
 * behind most listed first, then finish the trip and note what went unused.
 */
export function ReturnTrip({ trip }: { trip: Trip }) {
  const c = useColors();
  const { state, toggleReturnPacked } = useStore();
  const { easy, rest, notPacked, tracked } = returnChecklist(trip, state.bundles);
  const all = [...easy, ...rest];
  const packed = trip.returnPacked ?? {};
  const done = all.filter((e) => packed[e.key]).length;
  const complete = all.length > 0 && done === all.length;

  const rows = (entries: ChecklistEntry[]) =>
    entries.map((e, i) => (
      <CheckRow
        key={e.key}
        label={e.name}
        badge={e.quantity > 1 ? `×${e.quantity}` : undefined}
        checked={!!packed[e.key]}
        onToggle={() => toggleReturnPacked(trip.id, e.key)}
        last={i === entries.length - 1}
      />
    ));

  return (
    <View style={{ gap: space.lg }}>
      <Animated.View entering={FadeInDown.duration(400)}>
        <DuskCard>
          <View style={styles.summary}>
            <View style={{ flex: 1, gap: space.xs }}>
              <Kicker>{complete ? 'All repacked' : 'Heading home'}</Kicker>
              <T variant="title" tone="duskInk">
                {complete ? 'Ready to go home' : `${all.length - done} to repack`}
              </T>
              <T variant="caption" tone="duskMuted">
                {tracked
                  ? 'Only what you packed on the way out. Chargers and toiletries first.'
                  : 'Check the room before you leave — chargers and toiletries first.'}
              </T>
            </View>
            <Sun morning>
              <SunValue value={complete ? '✓' : all.length - done} label={complete ? 'done' : 'left'} />
            </Sun>
          </View>
          <ProgressBar done={done} total={all.length} height={8} trackColor={c.duskTrack} fillColor={c.duskGold} />
        </DuskCard>
      </Animated.View>

      {easy.length > 0 && (
        <Card style={{ gap: space.md, paddingBottom: space.xs }}>
          <View style={styles.groupHeader}>
            <EmojiBadge emoji="🔌" size={44} bg={c.secondarySoft} />
            <View style={{ flex: 1 }}>
              <T variant="section" style={{ fontSize: 18, lineHeight: 23 }}>
                Easy to leave behind
              </T>
              <T variant="caption" tone="muted">
                Chargers, cables and things in the bathroom
              </T>
            </View>
          </View>
          <View>{rows(easy)}</View>
        </Card>
      )}

      {rest.length > 0 && (
        <Card style={{ gap: space.md, paddingBottom: space.xs }}>
          <T variant="section" style={{ fontSize: 18, lineHeight: 23 }}>
            Everything else
          </T>
          <View>{rows(rest)}</View>
        </Card>
      )}

      {notPacked.length > 0 && (
        <Card style={{ gap: space.sm }}>
          <View style={styles.groupHeader}>
            <EmojiBadge emoji="🏠" size={44} bg={c.surfaceAlt} />
            <View style={{ flex: 1 }}>
              <T variant="section" style={{ fontSize: 18, lineHeight: 23 }}>
                You didn’t bring these
              </T>
              <T variant="caption" tone="muted">
                Not packed on the way out — no need to look for them.
              </T>
            </View>
          </View>
          <View style={styles.chips}>
            {notPacked.map((e) => (
              <View key={e.key} style={[styles.stayed, { borderColor: c.border }]}>
                <T variant="caption" tone="muted">
                  {e.quantity > 1 ? `${e.name} ×${e.quantity}` : e.name}
                </T>
              </View>
            ))}
          </View>
        </Card>
      )}

      {!tracked && all.length > 0 && (
        <T variant="caption" tone="muted" style={{ paddingHorizontal: space.xs }}>
          Tick items as you pack on the way out, and next time this list shows only what you brought.
        </T>
      )}

      {!trip.finishedOn && <FinishTrip trip={trip} />}
    </View>
  );
}

/** Mark the trip done and record what you packed but never used. */
function FinishTrip({ trip }: { trip: Trip }) {
  const c = useColors();
  const { state, finishTrip } = useStore();
  const [open, setOpen] = useState(false);
  const [unused, setUnused] = useState<string[]>(trip.unused ?? []);
  const entries = buildChecklist(trip, state.bundles);

  if (!open) {
    return (
      <Button title="Finish trip" icon="flag-outline" onPress={() => setOpen(true)} />
    );
  }

  return (
    <Animated.View entering={FadeIn.duration(200)}>
      <Card style={{ gap: space.md }}>
        <T variant="section" style={{ fontSize: 18, lineHeight: 23 }}>
          Anything you didn’t use?
        </T>
        <T variant="caption" tone="muted">
          Tap what stayed in the bag. After a couple of trips, Insights shows what you could leave at home.
        </T>
        <View style={styles.chips}>
          {entries.map((e) => (
            <Chip
              key={e.key}
              label={e.name}
              selected={unused.includes(e.key)}
              onPress={() => setUnused((u) => (u.includes(e.key) ? u.filter((k) => k !== e.key) : [...u, e.key]))}
            />
          ))}
        </View>
        <View style={styles.actions}>
          <View style={{ flex: 1 }}>
            <Button title="Cancel" variant="secondary" compact onPress={() => setOpen(false)} />
          </View>
          <View style={{ flex: 1 }}>
            <Button
              title={unused.length ? `Finish · ${unused.length} unused` : 'Finish trip'}
              compact
              onPress={() => {
                haptics.success();
                finishTrip(trip.id, unused);
              }}
            />
          </View>
        </View>
        <View style={styles.hint}>
          <Ionicons name="bulb-outline" size={14} color={c.muted} />
          <T variant="caption" tone="muted" style={{ flex: 1 }}>
            Forgot something on this trip? Log it below so it’s packed next time.
          </T>
        </View>
      </Card>
    </Animated.View>
  );
}

/** Shown once a trip is finished. */
export function FinishedBanner({ trip }: { trip: Trip }) {
  const c = useColors();
  const { reopenTrip } = useStore();
  return (
    <Card style={[styles.banner, { backgroundColor: c.accentSoft, borderColor: c.accentSoft }]}>
      <Ionicons name="home" size={20} color={c.accentInk} />
      <View style={{ flex: 1 }}>
        <T variant="heading" tone="accent">
          Welcome home
        </T>
        <T variant="caption" tone="muted">
          Finished {formatDay(trip.finishedOn!)}
          {trip.unused?.length ? ` · ${trip.unused.length} items unused` : ''}
        </T>
      </View>
      <Button title="Reopen" variant="secondary" compact onPress={() => reopenTrip(trip.id)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.xl },
  groupHeader: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  actions: { flexDirection: 'row', gap: space.md },
  hint: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  banner: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  stayed: { borderWidth: 1, borderStyle: 'dashed', borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6 },
});
