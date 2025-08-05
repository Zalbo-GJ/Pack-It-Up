import { seedState } from '../seed';
import type { AppState, Trip } from '../types';
import { departureProps, shortRange, widgetProps } from '../widgetSync';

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

  it('shows the soonest trip with countdown and progress, but no item names', () => {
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
      dates: 'Oct 26 – 29',
      days: 5,
      packed: 2,
      total: 6,
      place: '',
    });
  });

  it('never puts null in widget props (UserDefaults rejects it)', () => {
    const hasNull = (v: unknown): boolean =>
      v === null || (typeof v === 'object' && Object.values(v as object).some(hasNull));
    expect(hasNull(widgetProps(base))).toBe(false);
    const state: AppState = { ...base, trips: [trip({ bundleIds: [hygiene.id] })] };
    expect(hasNull(widgetProps(state, null))).toBe(false);
    expect(widgetProps(state, { symbol: 'sun.max.fill', label: 'Clear', hi: 30, lo: 22, unit: '°C' }).weather).toEqual({
      symbol: 'sun.max.fill',
      label: 'Clear',
      hi: 30,
      lo: 22,
    });
  });

  it('formats short date ranges', () => {
    expect(shortRange('2026-10-30', '2026-11-02')).toBe('Oct 30 – Nov 2');
    expect(shortRange('2026-10-30', '2026-10-30')).toBe('Oct 30');
  });

  it('only builds a departure card on the day of departure', () => {
    const leavingLater: AppState = { ...base, trips: [trip({ bundleIds: [hygiene.id] })] };
    expect(departureProps(leavingLater)).toBeNull();
    const leavingToday: AppState = {
      ...base,
      trips: [trip({ startDate: '2026-10-21', bundleIds: [hygiene.id], packed: { toothpaste: true } })],
    };
    expect(departureProps(leavingToday)).toEqual({ tripId: 't', name: 'Miami', left: 1, packed: 1, total: 6 });
  });
});
