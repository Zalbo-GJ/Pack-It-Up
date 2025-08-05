import { seedState } from '../seed';
import type { AppState, Trip } from '../types';
import { departureProps, widgetProps } from '../widgetSync';

const trip = (overrides: Partial<Trip>): Trip => ({
  id: 't',
  name: 'Miami',
  startDate: '2026-10-26',
  endDate: '2026-10-29',
  bundleIds: [],
  reminderDays: [],
  packed: {},
  notificationIds: [],
  ...overrides,
});

describe('widget data', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 21, 9, 0));
  });
  afterEach(() => jest.useRealTimers());

  const base = seedState();
  const hygiene = base.bundles[0];

  it('shows an empty widget with no upcoming trip', () => {
    expect(widgetProps(base)).toMatchObject({ empty: true });
    const finished: AppState = { ...base, trips: [trip({ finishedOn: '2026-10-20', startDate: '2026-10-18', endDate: '2026-10-23' })] };
    expect(widgetProps(finished)).toMatchObject({ empty: true });
  });

  it('shows the soonest trip with countdown, progress and next items', () => {
    const state: AppState = {
      ...base,
      trips: [
        trip({ id: 'later', name: 'Later', startDate: '2026-12-01', endDate: '2026-12-02' }),
        trip({ bundleIds: [hygiene.id], packed: { toothbrush: true, floss: true } }),
      ],
    };
    expect(widgetProps(state)).toEqual({
      empty: false,
      name: 'Miami',
      days: 5,
      packed: 2,
      total: 6,
      next: ['Toothpaste', 'Tongue scraper', 'Deodorant'],
    });
  });

  it('only builds a departure card on the day of departure', () => {
    const leavingLater: AppState = { ...base, trips: [trip({ bundleIds: [hygiene.id] })] };
    expect(departureProps(leavingLater)).toBeNull();
    const leavingToday: AppState = {
      ...base,
      trips: [trip({ startDate: '2026-10-21', bundleIds: [hygiene.id], packed: { toothpaste: true } })],
    };
    expect(departureProps(leavingToday)).toEqual({ tripId: 't', name: 'Miami', items: ['Toothbrush'], packed: 1, total: 6 });
  });
});
