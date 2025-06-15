import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { Confetti } from '@/components/Confetti';
import { TimeField } from '@/components/pickers';
import {
  Card,
  CheckRow,
  Chip,
  DuskCard,
  EmptyState,
  Kicker,
  ProgressBar,
  ScreenHeader,
  SectionHeader,
  Sun,
  SunValue,
  T,
  Toggle,
} from '@/components/ui';
import { itemKey } from '@/lib/checklist';
import { formatTime, today } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { notificationsSupported } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import { space, useColors } from '@/lib/theme';

export default function DailyScreen() {
  const c = useColors();
  const { state, updateDaily, toggleDailyChecked } = useStore();
  const { daily } = state;
  const bundle = state.bundles.find((b) => b.id === daily.bundleId);
  // Yesterday's ticks don't count.
  const checked = daily.checkedOn === today() ? daily.checked : {};
  const items = bundle?.items ?? [];
  const done = items.filter((i) => checked[itemKey(i.name)]).length;
  const complete = items.length > 0 && done === items.length;

  const [burst, setBurst] = useState(0);
  const wasComplete = useRef(complete);
  useEffect(() => {
    if (complete && !wasComplete.current) {
      haptics.success();
      setBurst((b) => b + 1);
    }
    wasComplete.current = complete;
  }, [complete]);

  const weekday = new Date().toLocaleDateString(undefined, { weekday: 'long' });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <ScreenHeader subtitle={weekday} title="Daily check" />
        <View style={styles.body}>
          <Animated.View entering={FadeInDown.duration(400)}>
            <DuskCard>
              <View style={styles.summary}>
                <View style={{ flex: 1, gap: space.xs }}>
                  <Kicker>{complete ? 'All clear' : 'Before you go'}</Kicker>
                  <T variant="title" tone="duskInk" style={{ fontSize: 26, lineHeight: 32 }}>
                    {complete ? 'Out you go' : bundle ? `${items.length - done} to grab` : 'Pick a bundle'}
                  </T>
                  <T variant="caption" tone="duskMuted">
                    {daily.enabled ? `Reminder every day · ${formatTime(daily.hour, daily.minute)}` : 'Daily reminder is off'}
                  </T>
                </View>
                <Sun morning>
                  <SunValue value={complete ? '✓' : items.length - done} label={complete ? 'done' : 'left'} />
                </Sun>
              </View>
              <ProgressBar done={done} total={items.length} height={8} trackColor={c.duskTrack} fillColor={c.accent} />
            </DuskCard>
          </Animated.View>

          {bundle ? (
            <Animated.View entering={FadeInDown.delay(80).duration(400)}>
              <Card style={{ paddingVertical: space.xs }}>
                {items.map((item, i) => (
                  <CheckRow
                    key={item.id}
                    label={item.name}
                    checked={!!checked[itemKey(item.name)]}
                    onToggle={() => toggleDailyChecked(itemKey(item.name))}
                    last={i === items.length - 1}
                  />
                ))}
              </Card>
            </Animated.View>
          ) : (
            <EmptyState emoji="🔑" title="Pick a bundle" body="Choose the things you carry every day." />
          )}

          <SectionHeader title="Reminder" />
          <Card style={{ gap: space.sm }}>
            <View style={styles.switchRow}>
              <View style={{ flex: 1, gap: 2 }}>
                <T variant="body">Remind me every day</T>
                <T variant="caption" tone="muted">
                  {daily.enabled ? `At ${formatTime(daily.hour, daily.minute)}` : 'Off'}
                </T>
              </View>
              <Toggle label="Daily reminder" value={daily.enabled} onChange={(enabled) => updateDaily({ enabled })} />
            </View>
            {daily.enabled && (
              <>
                <View style={[styles.divider, { backgroundColor: c.border }]} />
                <TimeField
                  label="Time"
                  hour={daily.hour}
                  minute={daily.minute}
                  onChange={(hour, minute) => updateDaily({ hour, minute })}
                />
              </>
            )}
            {!notificationsSupported && (
              <T variant="caption" tone="muted">
                Notifications arrive on your phone — not in the web preview.
              </T>
            )}
          </Card>

          <SectionHeader title="Daily bundle" />
          <View style={styles.chips}>
            {state.bundles.map((b) => (
              <Chip
                key={b.id}
                label={b.name}
                emoji={b.emoji}
                selected={b.id === daily.bundleId}
                onPress={() => updateDaily({ bundleId: b.id })}
              />
            ))}
          </View>
        </View>
      </ScrollView>
      <Confetti burst={burst} />
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 48 },
  body: { paddingHorizontal: space.xl, gap: space.lg },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.xl },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  divider: { height: StyleSheet.hairlineWidth },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
