import { addDays, parseDay, today } from './dates';
import type { AppState, Trip } from './types';

/** Reminders before the trip go out in the evening; the day-of one in the morning. */
export const EVENING_HOUR = 18;
export const MORNING_HOUR = 7;

/** When the "N days before" reminder for a trip fires. */
export function tripReminderTime(trip: Trip, daysBefore: number): Date {
  const date = parseDay(addDays(trip.startDate, -daysBefore));
  date.setHours(daysBefore === 0 ? MORNING_HOUR : EVENING_HOUR, 0, 0, 0);
  return date;
}

/** When a custom reminder ("YYYY-MM-DDTHH:mm", local time) fires. */
export function customReminderTime(at: string): Date {
  const [day, time = '18:00'] = at.split('T');
  const date = parseDay(day);
  const [h, m] = time.split(':').map(Number);
  date.setHours(h || 0, m || 0, 0, 0);
  return date;
}

export type UpcomingReminder = {
  key: string;
  at: Date;
  title: string;
  kind: 'trip' | 'daily';
  tripId?: string;
};

/** The next few reminders the app will send, soonest first. */
export function upcomingReminders(state: AppState, limit = 3): UpcomingReminder[] {
  const now = Date.now();
  const list: UpcomingReminder[] = [];

  for (const trip of state.trips) {
    if (trip.finishedOn || trip.endDate < today()) continue;
    for (const days of trip.reminderDays) {
      const at = tripReminderTime(trip, days);
      if (at.getTime() <= now) continue;
      const when = days === 0 ? 'leaving today' : days === 1 ? 'day before' : `${days} days before`;
      list.push({ key: `${trip.id}-${days}`, at, title: `${trip.name} · ${when}`, kind: 'trip', tripId: trip.id });
    }
    for (const custom of trip.customReminders ?? []) {
      const at = customReminderTime(custom);
      if (at.getTime() <= now) continue;
      list.push({ key: `${trip.id}-${custom}`, at, title: `${trip.name} · your reminder`, kind: 'trip', tripId: trip.id });
    }
  }

  const { daily } = state;
  if (daily.enabled) {
    const at = new Date();
    at.setHours(daily.hour, daily.minute, 0, 0);
    if (at.getTime() <= now) at.setDate(at.getDate() + 1);
    list.push({ key: 'daily', at, title: 'Daily check', kind: 'daily' });
  }

  return list.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, limit);
}
