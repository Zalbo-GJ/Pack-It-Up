import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';

import { DateField } from '@/components/pickers';
import {
  Button,
  Card,
  Chip,
  DuskCard,
  Field,
  Kicker,
  ScreenHeader,
  SectionHeader,
  Sun,
  SunValue,
  T,
} from '@/components/ui';
import { addDays, countdownLabel, formatDay, tripLength, today } from '@/lib/dates';
import { goBack } from '@/lib/navigation';
import { notificationsSupported } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import { space, useColors } from '@/lib/theme';

const REMINDER_OPTIONS = [
  { days: 7, label: '1 week before' },
  { days: 3, label: '3 days before' },
  { days: 1, label: 'Day before' },
  { days: 0, label: 'Morning of' },
];

export default function EditTripScreen() {
  const c = useColors();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, saveTrip } = useStore();
  const existing = state.trips.find((t) => t.id === id);

  const [name, setName] = useState(existing?.name ?? '');
  const [startDate, setStartDate] = useState(existing?.startDate ?? addDays(today(), 7));
  const [endDate, setEndDate] = useState(existing?.endDate ?? addDays(today(), 10));
  const [bundleIds, setBundleIds] = useState<string[]>(existing?.bundleIds ?? []);
  const [reminderDays, setReminderDays] = useState<number[]>(existing?.reminderDays ?? [3, 1, 0]);
  const [saving, setSaving] = useState(false);

  const toggle = <T,>(list: T[], value: T) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const onStartChange = (day: string) => {
    setStartDate(day);
    if (endDate < day) setEndDate(day);
  };
  // The pickers enforce this too; the clamp covers inputs that don't (web).
  const onEndChange = (day: string) => setEndDate(day < startDate ? startDate : day);

  const missing = !name.trim() ? 'Give your trip a name' : bundleIds.length === 0 ? 'Pick at least one bundle' : null;

  const onSave = async () => {
    setSaving(true);
    const tripId = await saveTrip({
      id: existing?.id,
      name: name.trim(),
      startDate,
      endDate,
      bundleIds,
      reminderDays,
    });
    if (existing) goBack();
    else router.replace({ pathname: '/trip/[id]', params: { id: tripId } });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader back="close" sheet={Platform.OS === 'ios'} title={existing ? 'Edit trip' : 'New trip'} />
      <View style={styles.body}>
        {/* Live preview of the trip card as you fill the form in. */}
        <DuskCard>
          <View style={styles.preview}>
            <View style={{ flex: 1, gap: space.xs }}>
              <Kicker>{`Leaving ${countdownLabel(startDate)}`}</Kicker>
              <T variant="title" tone="duskInk" numberOfLines={2}>
                {name.trim() || 'Where to?'}
              </T>
              <T variant="caption" tone="duskMuted">
                {formatDay(startDate)} → {formatDay(endDate)}
              </T>
              <T variant="caption" tone="duskMuted">
                {bundleIds.length} {bundleIds.length === 1 ? 'bundle' : 'bundles'} · {reminderDays.length}{' '}
                {reminderDays.length === 1 ? 'reminder' : 'reminders'}
              </T>
            </View>
            <Sun size={76}>
              <SunValue value={tripLength(startDate, endDate)} label="days" />
            </Sun>
          </View>
        </DuskCard>

        <Field
          label="Trip name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Lisbon weekend"
          autoFocus={!existing}
        />

        <SectionHeader title="When" />
        <Card style={{ gap: space.xs, paddingVertical: space.sm }}>
          <DateField label="Leaving" value={startDate} onChange={onStartChange} />
          <View style={[styles.divider, { backgroundColor: c.border }]} />
          <DateField label="Coming back" value={endDate} onChange={onEndChange} minimum={startDate} />
        </Card>

        <SectionHeader title={`Bundles · ${bundleIds.length} selected`} />
        <View style={styles.chips}>
          {state.bundles.map((b) => (
            <Chip
              key={b.id}
              label={b.name}
              emoji={b.emoji}
              selected={bundleIds.includes(b.id)}
              onPress={() => setBundleIds((ids) => toggle(ids, b.id))}
            />
          ))}
        </View>

        <SectionHeader title="Reminders" />
        <View style={styles.chips}>
          {REMINDER_OPTIONS.map((o) => (
            <Chip
              key={o.days}
              label={o.label}
              selected={reminderDays.includes(o.days)}
              onPress={() => setReminderDays((d) => toggle(d, o.days))}
            />
          ))}
        </View>
        {!notificationsSupported && (
          <T variant="caption" tone="muted">
            Reminders are delivered on your phone — not in the web preview.
          </T>
        )}

        <View style={{ gap: space.sm, marginTop: space.lg }}>
          <Button
            title={existing ? 'Save changes' : 'Create trip'}
            icon={existing ? 'checkmark' : 'rocket-outline'}
            onPress={onSave}
            disabled={!!missing || saving}
          />
          {missing && (
            <T variant="caption" tone="muted" style={{ textAlign: 'center' }}>
              {missing}
            </T>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 64 },
  body: { paddingHorizontal: space.xl, gap: space.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  preview: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  divider: { height: StyleSheet.hairlineWidth },
});
