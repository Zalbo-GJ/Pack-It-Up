import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { daysBetween, toDayString } from './dates';
import { customReminderTime, tripReminderTime } from './reminders';
import type { DailySettings, Trip } from './types';

// Local notifications aren't available in the browser preview.
const supported = Platform.OS !== 'web';

if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission(): Promise<boolean> {
  if (!supported) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Packing reminders',
      // eslint-disable-next-line import/namespace -- re-exported via `export *`, which the resolver misses
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

async function cancel(ids: string[]) {
  if (!supported) return;
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
}

function reminderText(trip: Trip, daysBefore: number) {
  if (daysBefore === 0) {
    return { title: `${trip.name} is today ✈️`, body: 'Grab your last-minute items before you head out.' };
  }
  const when = daysBefore === 1 ? 'tomorrow' : `in ${daysBefore} days`;
  return { title: `Time to pack for ${trip.name}`, body: `You leave ${when}. Open your checklist.` };
}

/** Cancels the trip's old reminders and schedules fresh ones. Returns the new ids. */
export async function scheduleTripReminders(trip: Trip): Promise<string[]> {
  await cancel(trip.notificationIds);
  const custom = trip.customReminders ?? [];
  if (!supported || (trip.reminderDays.length === 0 && custom.length === 0)) return [];
  if (!(await ensurePermission())) return [];

  const ids: string[] = [];
  for (const daysBefore of trip.reminderDays) {
    const date = tripReminderTime(trip, daysBefore);
    if (date.getTime() <= Date.now()) continue;

    const id = await Notifications.scheduleNotificationAsync({
      content: { ...reminderText(trip, daysBefore), data: { url: `/trip/${trip.id}` } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: 'reminders',
      },
    });
    ids.push(id);
  }
  for (const at of custom) {
    const date = customReminderTime(at);
    if (date.getTime() <= Date.now()) continue;
    // Word it by how far the reminder is from the trip, like the presets.
    const daysBefore = daysBetween(toDayString(date), trip.startDate);
    const text =
      daysBefore >= 0
        ? reminderText(trip, daysBefore)
        : { title: `Pack for home: ${trip.name}`, body: 'Check the “Coming home” list before you leave.' };
    const id = await Notifications.scheduleNotificationAsync({
      content: { ...text, data: { url: `/trip/${trip.id}` } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'reminders' },
    });
    ids.push(id);
  }
  return ids;
}

export async function cancelTripReminders(trip: Trip) {
  await cancel(trip.notificationIds);
}

/** Schedules (or clears) the repeating "leaving the house" reminder. */
export async function scheduleDailyReminder(daily: DailySettings): Promise<string | null> {
  if (daily.notificationId) await cancel([daily.notificationId]);
  if (!supported || !daily.enabled) return null;
  if (!(await ensurePermission())) return null;

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Before you head out 🔑',
      body: 'Quick check: do you have everything?',
      data: { url: '/daily' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: daily.hour,
      minute: daily.minute,
      channelId: 'reminders',
    },
  });
}

export const notificationsSupported = supported;
