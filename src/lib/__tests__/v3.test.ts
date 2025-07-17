import { makeBackup, parseBackup } from '../backup';
import { findTripCandidates, tripNameFrom, type CalendarEvent } from '../calendarImport';
import { computeInsights } from '../insights';
import { LIBRARY } from '../library';
import { passportWarning } from '../passport';
import { parseQuickAdd } from '../quickadd';
import { canGoHome, isUnderway, returnChecklist } from '../returnTrip';
import { seedState } from '../seed';
import type { AppState, Trip } from '../types';

const trip = (overrides: Partial<Trip> = {}): Trip => ({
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

describe('parseQuickAdd', () => {
  it('splits typed or dictated lists into clean items', () => {
    expect(parseQuickAdd('sunscreen, flip flops and a hat')).toEqual(['Sunscreen', 'Flip flops', 'Hat']);
    expect(parseQuickAdd('Phone charger & my passport + some snacks.')).toEqual(['Phone charger', 'Passport', 'Snacks']);
    expect(parseQuickAdd('socks\nSocks\n  ')).toEqual(['Socks']);
  });

  it('keeps single items with "and" inside a word intact', () => {
    expect(parseQuickAdd('Sandals')).toEqual(['Sandals']);
    expect(parseQuickAdd('Hand cream')).toEqual(['Hand cream']);
  });
});

describe('return trip', () => {
  it('knows when a trip is underway and when it can be repacked', () => {
    const t = trip();
    expect(isUnderway(t, '2026-10-25')).toBe(false);
    expect(isUnderway(t, '2026-10-27')).toBe(true);
    expect(canGoHome(t, '2026-11-02')).toBe(true);
    expect(canGoHome({ ...t, finishedOn: '2026-10-29' }, '2026-11-02')).toBe(false);
  });
});
