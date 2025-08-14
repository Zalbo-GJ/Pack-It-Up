import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { DateField } from '@/components/pickers';
import { Card, CardButton, DuskCard, Kicker, ScreenHeader, SectionHeader, Segment, T, type IconName } from '@/components/ui';
import { backupFileName, makeBackup, parseBackup } from '@/lib/backup';
import { confirmDestructive } from '@/lib/confirm';
import { addDays, formatFullDay, today } from '@/lib/dates';
import { pickTextFile, shareTextFile } from '@/lib/files';
import { haptics } from '@/lib/haptics';
import { computeInsights } from '@/lib/insights';
import { useStore } from '@/lib/store';
import { font, radius, space, useColors } from '@/lib/theme';
import type { AppearancePref, TempUnitPref } from '@/lib/types';
import { preferredUnit } from '@/lib/weather';

/** Insights, passport, and tools: calendar import, bundle library, backup. */
export default function YouScreen() {
  const { state } = useStore();
  const insights = computeInsights(state);

  return (
    <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <ScreenHeader subtitle="Your packing" title="You" />
      <View style={styles.body}>
        <Animated.View entering={FadeInDown.duration(400)}>
          <DuskCard>
            <Kicker>Your travels so far</Kicker>
            <View style={styles.stats}>
              <Stat value={insights.tripsTaken} label={insights.tripsTaken === 1 ? 'trip' : 'trips'} />
              <Stat value={insights.daysAway} label="days away" />
              <Stat value={insights.itemsPacked} label="items packed" />
            </View>
          </DuskCard>
        </Animated.View>

        <Insights />

        <SectionHeader title="Passport" />
        <PassportCard />

        <SectionHeader title="Preferences" />
        <AppearanceCard />
        <TemperatureCard />

        <SectionHeader title="Tools" />
        <Tool
          icon="calendar-outline"
          title="Import from calendar"
          body="Find upcoming trips in your calendar"
          onPress={() => router.push('/calendar')}
        />
        <Tool
          icon="library-outline"
          title="Bundle library"
          body="Ready-made bundles: baby, gym, festival and more"
          onPress={() => router.push('/library')}
        />
        <BackupCard />

        <SectionHeader title="About" />
        <AboutCard />
      </View>
    </ScrollView>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <T variant="metric" tone="duskInk" style={{ fontSize: 34, lineHeight: 38 }}>
        {value}
      </T>
      <T variant="caption" tone="duskMuted">
        {label}
      </T>
    </View>
  );
}

function Insights() {
  const c = useColors();
  const { state, removeItem } = useStore();
  const { mostForgotten, neverUsed, tripsTaken } = computeInsights(state);

  if (tripsTaken === 0 && mostForgotten.length === 0) {
    return (
      <Card>
        <T variant="caption" tone="muted">
          Insights appear after your first trip: what you forget most, and what you pack but never use.
        </T>
      </Card>
    );
  }

  return (
    <>
      {mostForgotten.length > 0 && (
        <>
          <SectionHeader title="Most forgotten" />
          <Card style={{ paddingVertical: space.xs }}>
            {mostForgotten.map((f, i) => (
              <View key={f.name} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}>
                <T variant="body" style={{ flex: 1 }}>
                  {f.name}
                </T>
                <T variant="caption" tone="secondary" style={{ fontFamily: font.semibold }}>
                  {f.times}×
                </T>
              </View>
            ))}
          </Card>
        </>
      )}

      <SectionHeader title="Packed but never used" />
      <Card style={{ paddingVertical: neverUsed.length ? space.xs : space.lg }}>
        {neverUsed.length === 0 ? (
          <T variant="caption" tone="muted">
            When you finish a trip, note what stayed in the bag. Items unused on two or more trips show up here.
          </T>
        ) : (
          neverUsed.map((n, i) => (
            <View key={n.name} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}>
              <View style={{ flex: 1 }}>
                <T variant="body">{n.name}</T>
                <T variant="caption" tone="muted">
                  Unused on {n.unusedOn} of {n.packedOn} trips
                </T>
              </View>
              {n.bundleIds.length > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${n.name} from your bundles`}
                  hitSlop={6}
                  onPress={() => {
                    haptics.select();
                    for (const bundleId of n.bundleIds) {
                      const item = state.bundles.find((b) => b.id === bundleId)?.items.find((it) => it.name.toLowerCase() === n.name.toLowerCase());
                      if (item) removeItem(bundleId, item.id);
                    }
                  }}
                  style={[styles.pill, { borderColor: c.border }]}
                >
                  <T variant="caption" style={{ fontFamily: font.semibold }}>
                    Remove
                  </T>
                </Pressable>
              )}
            </View>
          ))
        )}
      </Card>
    </>
  );
}

function PassportCard() {
  const c = useColors();
  const { state, setPassportExpiry } = useStore();
  const expiry = state.profile.passportExpiry;
  const soon = expiry && expiry < addDays(today(), 183);

  return (
    <Card style={{ gap: space.sm }}>
      {expiry ? (
        <>
          <DateField label="Expires" value={expiry} onChange={setPassportExpiry} />
          {soon && (
            <View style={styles.warn}>
              <Ionicons name="alert-circle" size={16} color={c.secondaryInk} />
              <T variant="caption" tone="secondary" style={{ flex: 1 }}>
                {expiry < today() ? 'Expired' : 'Expires'} {formatFullDay(expiry)} — many countries need 6 months left. Consider renewing.
              </T>
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Remove passport date"
            hitSlop={6}
            onPress={() => setPassportExpiry(null)}
          >
            <T variant="caption" tone="muted" style={{ textDecorationLine: 'underline' }}>
              Remove date
            </T>
          </Pressable>
        </>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add passport expiry"
          onPress={() => setPassportExpiry(addDays(today(), 365 * 5))}
          style={styles.toolRow}
        >
          <Ionicons name="id-card-outline" size={22} color={c.text} />
          <View style={{ flex: 1 }}>
            <T variant="heading">Add passport expiry</T>
            <T variant="caption" tone="muted">
              We’ll warn you before trips if it’s running out.
            </T>
          </View>
          <Ionicons name="add" size={20} color={c.faint} />
        </Pressable>
      )}
    </Card>
  );
}

const APPEARANCES: { value: AppearancePref; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** Light, dark, or follow the phone. */
function AppearanceCard() {
  const c = useColors();
  const { state, setAppearance } = useStore();
  const current = APPEARANCES.findIndex((a) => a.value === state.profile.appearance);

  return (
    <Card style={{ gap: space.md }}>
      <View style={styles.toolRow}>
        <View style={[styles.toolIcon, { backgroundColor: c.tertiarySoft }]}>
          <Ionicons name={c.scheme === 'dark' ? 'moon-outline' : 'sunny-outline'} size={20} color={c.text} />
        </View>
        <View style={{ flex: 1 }}>
          <T variant="heading">Theme</T>
          <T variant="caption" tone="muted">
            {state.profile.appearance === 'system' ? 'Following your phone’s setting' : `Always ${state.profile.appearance}`}
          </T>
        </View>
      </View>
      <Segment
        options={APPEARANCES.map((a) => a.label)}
        value={Math.max(0, current)}
        onChange={(i) => {
          haptics.select();
          setAppearance(APPEARANCES[i].value);
        }}
      />
    </Card>
  );
}

const TEMP_UNITS: { value: TempUnitPref; label: string }[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'C', label: '°C' },
  { value: 'F', label: '°F' },
];

/** Celsius or Fahrenheit for forecasts and widgets, or follow the phone's region. */
function TemperatureCard() {
  const c = useColors();
  const { state, setTempUnit } = useStore();
  const pref = state.profile.tempUnit;
  const current = TEMP_UNITS.findIndex((u) => u.value === pref);

  return (
    <Card style={{ gap: space.md }}>
      <View style={styles.toolRow}>
        <View style={[styles.toolIcon, { backgroundColor: c.tertiarySoft }]}>
          <Ionicons name="thermometer-outline" size={20} color={c.text} />
        </View>
        <View style={{ flex: 1 }}>
          <T variant="heading">Temperature</T>
          <T variant="caption" tone="muted">
            {pref === 'auto' ? `From your region (${preferredUnit()})` : pref === 'C' ? 'Always Celsius' : 'Always Fahrenheit'}
          </T>
        </View>
      </View>
      <Segment
        options={TEMP_UNITS.map((u) => u.label)}
        value={Math.max(0, current)}
        onChange={(i) => {
          haptics.select();
          setTempUnit(TEMP_UNITS[i].value);
        }}
      />
    </Card>
  );
}

function Tool({ icon, title, body, onPress }: { icon: IconName; title: string; body: string; onPress: () => void }) {
  const c = useColors();
  return (
    <CardButton accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={styles.toolRow}>
      <View style={[styles.toolIcon, { backgroundColor: c.tertiarySoft }]}>
        <Ionicons name={icon} size={20} color={c.text} />
      </View>
      <View style={{ flex: 1 }}>
        <T variant="heading">{title}</T>
        <T variant="caption" tone="muted">
          {body}
        </T>
      </View>
      <Ionicons name="chevron-forward" size={18} color={c.faint} />
    </CardButton>
  );
}

/** Export everything to a file, or restore from one. */
function BackupCard() {
  const c = useColors();
  const { state, importState } = useStore();
  const [message, setMessage] = useState<{ tone: 'accent' | 'secondary'; text: string } | null>(null);
  const [pending, setPending] = useState<ReturnType<typeof parseBackup> | null>(null);

  const onExport = async () => {
    try {
      await shareTextFile(backupFileName(), makeBackup(state));
      setMessage({ tone: 'accent', text: 'Backup ready — save it somewhere safe, like Files or iCloud Drive.' });
    } catch {
      setMessage({ tone: 'secondary', text: 'Couldn’t create the backup. Please try again.' });
    }
  };

  const onPick = async () => {
    setMessage(null);
    try {
      const text = await pickTextFile();
      if (text === null) return;
      setPending(parseBackup(text));
    } catch (e) {
      setMessage({ tone: 'secondary', text: (e as Error).message || 'Couldn’t read that file.' });
    }
  };

  const onRestore = async () => {
    if (!pending) return;
    await importState(pending);
    haptics.success();
    setPending(null);
    setMessage({ tone: 'accent', text: 'Restored. Your bundles, trips and reminders are back.' });
  };

  return (
    <Card style={{ gap: space.md }}>
      <View style={styles.toolRow}>
        <View style={[styles.toolIcon, { backgroundColor: c.tertiarySoft }]}>
          <Ionicons name="cloud-download-outline" size={20} color={c.text} />
        </View>
        <View style={{ flex: 1 }}>
          <T variant="heading">Backup & restore</T>
          <T variant="caption" tone="muted">
            Keep a copy of everything, or move to a new phone.
          </T>
        </View>
      </View>

      {pending ? (
        <View style={{ gap: space.sm }}>
          <T variant="caption" style={{ color: c.text }}>
            Replace everything on this phone with the backup ({pending.bundles?.length ?? 0} bundles, {pending.trips?.length ?? 0} trips)? This can’t be undone.
          </T>
          <View style={styles.actions}>
            <ActionButton label="Cancel" onPress={() => setPending(null)} />
            <ActionButton label="Restore" filled onPress={onRestore} />
          </View>
        </View>
      ) : (
        <View style={styles.actions}>
          <ActionButton label="Export backup" icon="share-outline" onPress={onExport} />
          <ActionButton label="Restore" icon="folder-open-outline" onPress={onPick} />
        </View>
      )}

      {message && (
        <T variant="caption" tone={message.tone}>
          {message.text}
        </T>
      )}
    </Card>
  );
}

/** Version, privacy policy, and a way to erase everything. */
function AboutCard() {
  const c = useColors();
  const { resetAll } = useStore();
  const [erased, setErased] = useState(false);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Card style={{ paddingVertical: space.xs }}>
      <View style={[styles.row, { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}>
        <Ionicons name="information-circle-outline" size={20} color={c.muted} />
        <T variant="body" style={{ flex: 1 }}>
          Pack It Up
        </T>
        <T variant="caption" tone="muted">
          Version {version}
        </T>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Privacy policy"
        onPress={() => router.push('/privacy')}
        style={[styles.row, { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}
      >
        <Ionicons name="shield-checkmark-outline" size={20} color={c.muted} />
        <T variant="body" style={{ flex: 1 }}>
          Privacy policy
        </T>
        <Ionicons name="chevron-forward" size={18} color={c.faint} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Delete all data"
        onPress={() =>
          confirmDestructive(
            'Delete all data?',
            'Your trips, bundles, checklists and reminders will be erased from this phone. This can’t be undone — export a backup first if you might want them.',
            async () => {
              await resetAll();
              haptics.success();
              setErased(true);
            },
          )
        }
        style={styles.row}
      >
        <Ionicons name="trash-outline" size={20} color={c.secondaryInk} />
        <View style={{ flex: 1 }}>
          <T variant="body" tone="secondary">
            Delete all data
          </T>
          {erased && (
            <T variant="caption" tone="muted">
              Done — you’re starting fresh.
            </T>
          )}
        </View>
      </Pressable>
    </Card>
  );
}

function ActionButton({ label, icon, filled, onPress }: { label: string; icon?: IconName; filled?: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => {
        haptics.select();
        onPress();
      }}
      style={({ pressed }) => [
        styles.action,
        filled ? { backgroundColor: c.ink, borderColor: c.ink } : { borderColor: c.border },
        pressed && { opacity: 0.7 },
      ]}
    >
      {icon && <Ionicons name={icon} size={16} color={filled ? c.onInk : c.text} />}
      <T variant="caption" style={{ fontFamily: font.semibold, color: filled ? c.onInk : c.text }}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingBottom: 48 },
  body: { paddingHorizontal: space.xl, gap: space.lg },
  stats: { flexDirection: 'row', gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  pill: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6 },
  warn: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  toolIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: space.sm },
  action: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingVertical: space.md,
  },
});
