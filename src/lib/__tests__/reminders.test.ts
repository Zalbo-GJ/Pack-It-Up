import { customReminderTime, tripReminderTime, upcomingReminders } from '../reminders';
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
  forgotten: [],
  shopping: [],
  profile: { passportExpiry: null, appearance: 'system', tempUnit: 'auto' },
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

describe('customReminderTime', () => {
  it('fires at the chosen local day and time', () => {
    expect(customReminderTime('2026-10-24T09:30')).toEqual(new Date(2026, 9, 24, 9, 30));
  });
});

describe('upcomingReminders', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 19, 14, 0)); // Mon 19 Oct, 2pm
  });
  afterEach(() => jest.useRealTimers());

  it('lists future reminders soonest first and drops ones already past', () => {
    const list = upcomingReminders(
      state([
        trip({ id: 'miami', name: 'Miami', reminderDays: [7, 3, 1, 0] }), // 7 days before = Oct 19 6pm
        // 3 days before was Oct 18 (past); the day before is Oct 20, 6pm.
        trip({ id: 'soon', name: 'Soon', startDate: '2026-10-21', endDate: '2026-10-22', reminderDays: [3, 1] }),
      ]),
      10,
    );
    expect(list.map((r) => r.key)).toEqual(['miami-7', 'soon-1', 'miami-3', 'miami-1', 'miami-0']);
    expect(list[1].title).toBe('Soon · day before');
  });

  it('includes reminders on a chosen day, skipping past ones', () => {
    const list = upcomingReminders(
      state([trip({ id: 'p', name: 'Paris', customReminders: ['2026-10-18T09:00', '2026-10-22T08:15'] })]),
      10,
    );
    expect(list).toEqual([expect.objectContaining({ key: 'p-2026-10-22T08:15', title: 'Paris · your reminder', tripId: 'p' })]);
    expect(list[0].at).toEqual(new Date(2026, 9, 22, 8, 15));
  });

  it('includes the next daily check, rolling to tomorrow once today’s time has passed', () => {
    const [daily] = upcomingReminders(state([], true));
    expect(daily).toMatchObject({ kind: 'daily', at: new Date(2026, 9, 20, 7, 30) });
  });

  it('skips trips already marked finished', () => {
    const list = upcomingReminders(state([trip({ id: 'done', reminderDays: [1], finishedOn: '2026-10-19' })]));
    expect(list).toEqual([]);
  });

  it('ignores trips that have ended and respects the limit', () => {
    const list = upcomingReminders(
      state([
        trip({ id: 'past', startDate: '2026-10-01', endDate: '2026-10-05', reminderDays: [0] }),
        trip({ id: 'next', reminderDays: [3, 1, 0] }),
      ]),
      2,
    );
    expect(list.map((r) => r.key)).toEqual(['next-3', 'next-1']);
  });
});
