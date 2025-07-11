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
import { space, useColors } from '@/lib/theme';
import type { Trip } from '@/lib/types';

/**
 * "Coming home" view: repack for the trip home with the things people leave
 * behind most listed first, then finish the trip and note what went unused.
 */
export function ReturnTrip({ trip }: { trip: Trip }) {
  const c = useColors();
  const { state, toggleReturnPacked } = useStore();
  const { easy, rest } = returnChecklist(trip, state.bundles);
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
                Check the room before you leave — chargers and toiletries first.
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

      {!trip.finishedOn && <FinishTrip trip={trip} />}
    </View>
  );
}
