import { tripReminderTime, upcomingReminders } from '../reminders';
import type { AppState, Trip } from '../types';

const trip = (overrides: Partial<Trip>): Trip => ({
  id: 't',
  name: 'Trip',
  startDate: '2026-10-26',
  endDate: '2026-10-29',
  bundleIds: [],
  reminderDays: [],
  packed: {},
  notificationIds: [],
  ...overrides,
});

const state = (trips: Trip[], dailyEnabled = false): AppState => ({
  bundles: [],
  trips,
  daily: {
    enabled: dailyEnabled,
    hour: 7,
    minute: 30,
    bundleId: null,
    checkedOn: '2026-10-19',
    checked: {},
    notificationId: null,
  },
});

describe('tripReminderTime', () => {
  it('fires at 6pm on days before and 7am on the day itself', () => {
    const t = trip({});
    expect(tripReminderTime(t, 3)).toEqual(new Date(2026, 9, 23, 18, 0));
    expect(tripReminderTime(t, 0)).toEqual(new Date(2026, 9, 26, 7, 0));
  });
});

describe('upcomingReminders', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 19, 14, 0)); // Mon 19 Oct, 2pm
  });
  afterEach(() => jest.useRealTimers());
});
