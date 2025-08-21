import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { DestinationField } from '@/components/DestinationField';
import { DateField, TimeField } from '@/components/pickers';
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
import { itemKey } from '@/lib/checklist';
import { addDays, countdownLabel, formatDay, tripLength, today } from '@/lib/dates';
import { haptics } from '@/lib/haptics';
import { newId } from '@/lib/id';
import { parseQuickAdd } from '@/lib/quickadd';
import { goBack } from '@/lib/navigation';
import { notificationsSupported } from '@/lib/notifications';
import { useStore } from '@/lib/store';
import { suggestedPicks, templateBundleIds, templateFor, TEMPLATES } from '@/lib/templates';
import { radius, space, type, useColors } from '@/lib/theme';
import type { Destination, Item, TripType } from '@/lib/types';

const REMINDER_OPTIONS = [
  { days: 7, label: '1 week before' },
  { days: 3, label: '3 days before' },
  { days: 1, label: 'Day before' },
  { days: 0, label: 'Morning of' },
];

const toggle = <V,>(list: V[], value: V) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export default function EditTripScreen() {
  const c = useColors();
  // `name`, `start` and `end` prefill a new trip (from calendar import).
  const { id, name: presetName, start, end } = useLocalSearchParams<{ id?: string; name?: string; start?: string; end?: string }>();
  const { state, saveTrip } = useStore();
  const existing = state.trips.find((t) => t.id === id);

  const [name, setName] = useState(existing?.name ?? presetName ?? '');
  const [tripType, setTripType] = useState<TripType | undefined>(existing?.type);
  const [destination, setDestination] = useState<Destination | undefined>(existing?.destination);
  const [startDate, setStartDate] = useState(existing?.startDate ?? start ?? addDays(today(), 7));
  const [endDate, setEndDate] = useState(existing?.endDate ?? end ?? start ?? addDays(today(), 10));
  const [bundleIds, setBundleIds] = useState<string[]>(existing?.bundleIds ?? []);
  const [extras, setExtras] = useState<string[]>(existing?.extras?.map((i) => i.name) ?? []);
  const [extraDraft, setExtraDraft] = useState('');
  const [reminderDays, setReminderDays] = useState<number[]>(existing?.reminderDays ?? [3, 1, 0]);
  // Reminders on a day you pick, "YYYY-MM-DDTHH:mm".
  const [customReminders, setCustomReminders] = useState<string[]>(existing?.customReminders ?? []);
  const [saving, setSaving] = useState(false);

  const template = templateFor(tripType);

  const onStartChange = (day: string) => {
    setStartDate(day);
    if (endDate < day) setEndDate(day);
  };
  // The pickers enforce this too; the clamp covers inputs that don't (web).
  const onEndChange = (day: string) => setEndDate(day < startDate ? startDate : day);

  const onPickType = (t: TripType) => {
    if (tripType === t) {
      setTripType(undefined);
      return;
    }
    setTripType(t);
    // Add the template's bundles to whatever is already picked.
    const ids = templateBundleIds(templateFor(t)!, state.bundles);
    setBundleIds((current) => [...current, ...ids.filter((x) => !current.includes(x))]);
  };

  const addExtra = (text: string) => {
    const names = parseQuickAdd(text);
    setExtras((list) => [...list, ...names.filter((n) => !list.some((e) => itemKey(e) === itemKey(n)))]);
  };
  const removeExtra = (name: string) => setExtras((list) => list.filter((e) => e !== name));

  // Things this kind of trip needs, plus things you've forgotten before.
  const picks = template ? suggestedPicks(template, state.bundles, bundleIds, extras) : [];
  const covered = new Set([
    ...extras.map(itemKey),
    ...picks.map(itemKey),
    ...state.bundles.filter((b) => bundleIds.includes(b.id)).flatMap((b) => b.items.map((i) => itemKey(i.name))),
  ]);
  const forgotPicks = [...new Set(state.forgotten.map((f) => f.name))].filter((n) => !covered.has(itemKey(n)));

  const missing = !name.trim() ? 'Give your trip a name' : bundleIds.length === 0 ? 'Pick at least one bundle' : null;

  const onSave = async () => {
    setSaving(true);
    // Keep the ids of extras that already existed so nothing else changes.
    const extraItems: Item[] = extras.map(
      (n) =>
        existing?.extras?.find((i) => itemKey(i.name) === itemKey(n)) ?? {
          id: newId(),
          name: n,
          perDays: null,
          lastMinute: false,
        },
    );
    const tripId = await saveTrip({
      id: existing?.id,
      name: name.trim(),
      type: tripType,
      destination,
      startDate,
      endDate,
      bundleIds,
      extras: extraItems,
      reminderDays,
      customReminders: [...new Set(customReminders)].sort(),
    });
    if (existing) goBack();
    else router.replace({ pathname: '/trip/[id]', params: { id: tripId } });
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <ScreenHeader back="close" sheet={Platform.OS === 'ios'} title={existing ? 'Edit trip' : 'New trip'} />
      <View style={styles.body}>
        {/* Live preview of the trip card as you fill the form in. */}
        <DuskCard>
          <View style={styles.preview}>
            <View style={{ flex: 1, gap: space.xs }}>
              <Kicker>{`${template ? `${template.label} · ` : ''}Leaving ${countdownLabel(startDate)}`}</Kicker>
              <T variant="title" tone="duskInk" numberOfLines={2}>
                {name.trim() || 'Where to?'}
              </T>
              <T variant="caption" tone="duskMuted">
                {destination ? `${destination.name} · ` : ''}
                {formatDay(startDate)} → {formatDay(endDate)}
              </T>
              <T variant="caption" tone="duskMuted">
                {bundleIds.length} {bundleIds.length === 1 ? 'bundle' : 'bundles'}
                {extras.length ? ` · ${extras.length} extras` : ''} · {reminderDays.length + customReminders.length}{' '}
                {reminderDays.length + customReminders.length === 1 ? 'reminder' : 'reminders'}
              </T>
            </View>
            <Sun size={76}>
              <SunValue value={template ? template.emoji : tripLength(startDate, endDate)} label={template ? undefined : 'days'} />
            </Sun>
          </View>
        </DuskCard>

        <Field label="Trip name" value={name} onChangeText={setName} placeholder="e.g. Lisbon weekend" autoFocus={!existing} />

        <SectionHeader title="What kind of trip?" />
        <View style={styles.chips}>
          {TEMPLATES.map((t) => (
            <Chip key={t.type} label={t.label} emoji={t.emoji} selected={tripType === t.type} onPress={() => onPickType(t.type)} />
          ))}
        </View>

        <SectionHeader title="Where" />
        <DestinationField value={destination} onChange={setDestination} />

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

        <SectionHeader title="Just for this trip" />
        <Card style={{ gap: space.md }}>
          {(picks.length > 0 || forgotPicks.length > 0) && (
            <View style={{ gap: space.sm }}>
              {picks.length > 0 && (
                <>
                  <T variant="label" tone="muted">{`Smart picks for ${template!.label.toLowerCase()}`}</T>
                  <View style={styles.chips}>
                    {picks.map((p) => (
                      <SuggestChip key={p} label={p} onPress={() => addExtra(p)} />
                    ))}
                  </View>
                </>
              )}
              {forgotPicks.length > 0 && (
                <>
                  <T variant="label" tone="secondary">Forgot last time</T>
                  <View style={styles.chips}>
                    {forgotPicks.map((p) => (
                      <SuggestChip key={p} label={p} attention onPress={() => addExtra(p)} />
                    ))}
                  </View>
                </>
              )}
            </View>
          )}

          {extras.length > 0 && (
            <View style={styles.chips}>
              {extras.map((e) => (
                <Animated.View key={e} entering={FadeIn.duration(150)}>
                  <Chip label={e} selected onPress={() => removeExtra(e)} />
                </Animated.View>
              ))}
            </View>
          )}

          <View style={[styles.addRow, { backgroundColor: c.surfaceAlt }]}>
            <Ionicons name="add" size={18} color={c.primaryInk} />
            <TextInput
              value={extraDraft}
              onChangeText={setExtraDraft}
              onSubmitEditing={(e) => {
                addExtra(e.nativeEvent.text);
                setExtraDraft('');
              }}
              submitBehavior="submit"
              blurOnSubmit={false}
              returnKeyType="done"
              placeholder="Add something else…"
              placeholderTextColor={c.faint}
              selectionColor={c.primary}
              style={[type.body, { flex: 1, color: c.text, paddingVertical: space.md }]}
            />
          </View>
          <T variant="caption" tone="muted">
            Extras are packed on this trip only. Tap one to remove it.
          </T>
        </Card>

        <SectionHeader title="Reminders" />
        <View style={styles.chips}>
          {REMINDER_OPTIONS.map((o) => (
            <Chip key={o.days} label={o.label} selected={reminderDays.includes(o.days)} onPress={() => setReminderDays((d) => toggle(d, o.days))} />
          ))}
        </View>
        {customReminders.map((at, i) => {
          const [day, time] = at.split('T');
          const [hour, minute] = time.split(':').map(Number);
          const update = (next: string) => setCustomReminders((list) => list.map((v, j) => (j === i ? next : v)));
          return (
            <Animated.View key={i} entering={FadeIn.duration(200)}>
              <Card style={styles.customReminder}>
                <View style={{ flex: 1 }}>
                  <DateField label="Remind me on" value={day} minimum={today()} onChange={(d) => update(`${d}T${time}`)} />
                  <TimeField
                    label="At"
                    hour={hour}
                    minute={minute}
                    onChange={(h, m) => update(`${day}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)}
                  />
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove this reminder"
                  hitSlop={8}
                  onPress={() => setCustomReminders((list) => list.filter((_, j) => j !== i))}
                >
                  <Ionicons name="close" size={20} color={c.faint} />
                </Pressable>
              </Card>
            </Animated.View>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a reminder on a specific day"
          onPress={() => {
            haptics.select();
            // Start from the evening two days before leaving, or tomorrow if that's passed.
            const twoBefore = addDays(startDate, -2);
            const day = twoBefore > today() ? twoBefore : addDays(today(), 1);
            setCustomReminders((list) => [...list, `${day}T18:00`]);
          }}
          style={[styles.addReminder, { borderColor: c.border }]}
        >
          <Ionicons name="add" size={18} color={c.primaryInk} />
          <T variant="body" tone="primary">
            Add a reminder on a specific day
          </T>
        </Pressable>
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

/** Dashed "+ item" pill for a suggestion that hasn't been added yet. */
function SuggestChip({ label, onPress, attention }: { label: string; onPress: () => void; attention?: boolean }) {
  const c = useColors();
  const ink = attention ? c.secondaryInk : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Add ${label}`}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={({ pressed }) => [
        styles.suggest,
        { borderColor: attention ? c.secondary : c.faint },
        pressed && { backgroundColor: c.surfaceAlt },
      ]}
    >
      <Ionicons name="add" size={14} color={ink} />
      <T variant="caption" style={{ color: ink, fontSize: 13.5 }}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 64 },
  body: { paddingHorizontal: space.xl, gap: space.lg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  preview: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  divider: { height: StyleSheet.hairlineWidth },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, borderRadius: radius.md, paddingHorizontal: space.md },
  suggest: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.pill,
    paddingVertical: 8,
    paddingHorizontal: 13,
  },
  customReminder: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, paddingVertical: space.sm },
  addReminder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
});
