import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { DateField } from '@/components/pickers';
import { Button, Card, Chip, Field, ScreenHeader, SectionHeader, T } from '@/components/ui';
import { addDays, tripLength, today } from '@/lib/dates';
import { notificationsSupported } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import { radius, space, useColors } from '@/lib/theme';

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
    if (existing) router.back();
    else router.replace({ pathname: '/trip/[id]', params: { id: tripId } });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <ScreenHeader back="close" subtitle={existing ? 'Edit trip' : 'New trip'} title={name.trim() || 'Where to?'} />
      <View style={styles.body}>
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
          <DateField label="Coming back" value={endDate} onChange={setEndDate} minimum={startDate} />
          <View style={[styles.lengthPill, { backgroundColor: c.primarySoft }]}>
            <T variant="label" tone="primary">
              {tripLength(startDate, endDate)}-day trip
            </T>
          </View>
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
  divider: { height: StyleSheet.hairlineWidth },
  lengthPill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    marginTop: space.sm,
    marginBottom: space.sm,
  },
});
