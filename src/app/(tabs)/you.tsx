import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { DateField } from '@/components/pickers';
import { Card, CardButton, DuskCard, Kicker, ScreenHeader, SectionHeader, T, type IconName } from '@/components/ui';
import { backupFileName, makeBackup, parseBackup } from '@/lib/backup';
import { addDays, formatFullDay, today } from '@/lib/dates';
import { pickTextFile, shareTextFile } from '@/lib/files';
import { haptics } from '@/lib/haptics';
import { computeInsights } from '@/lib/insights';
import { useStore } from '@/lib/store';
import { font, radius, space, useColors } from '@/lib/theme';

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
