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

  it('puts easy-to-forget things first', () => {
    const { bundles } = seedState();
    const t = trip({ bundleIds: bundles.slice(0, 4).map((b) => b.id) });
    const { easy, rest } = returnChecklist(t, bundles);
    const easyNames = easy.map((e) => e.name);
    expect(easyNames).toEqual(expect.arrayContaining(['Toothbrush', 'Phone charger', 'Travel adapter', 'Shampoo']));
    expect(rest.map((e) => e.name)).toContain('Socks');
  });
});

describe('passportWarning', () => {
  const t = { startDate: '2026-11-01', endDate: '2026-11-10' };
  it('warns when it expires before the trip or within six months after', () => {
    expect(passportWarning('2026-10-30', t)?.level).toBe('expired');
    expect(passportWarning('2027-02-01', t)).toMatchObject({ level: 'soon' });
    expect(passportWarning('2027-12-01', t)).toBeNull();
    expect(passportWarning(null, t)).toBeNull();
  });
});

describe('calendar import', () => {
  const ev = (title: string, start: string, end: string, allDay = false): CalendarEvent => ({
    id: title,
    title,
    start: new Date(start),
    end: new Date(end),
    allDay,
  });

  it('names trips from event titles', () => {
    expect(tripNameFrom('Flight to Lisbon')).toBe('Lisbon');
    expect(tripNameFrom('Weekend in New York')).toBe('New York');
    expect(tripNameFrom('Trip: Rome')).toBe('Rome');
    expect(tripNameFrom('Ski week')).toBe('Ski week');
  });

  it('finds travel events and multi-day all-day events, skipping planned trips', () => {
    const events = [
      ev('Flight to Lisbon', '2026-11-02T09:00:00', '2026-11-02T12:00:00'),
      ev('Dentist', '2026-11-03T09:00:00', '2026-11-03T10:00:00'),
      ev('Mum visiting', '2026-11-10T00:00:00', '2026-11-13T00:00:00', true),
      ev('Trip to Paris', '2026-10-26T08:00:00', '2026-10-26T09:00:00'),
    ];
    const out = findTripCandidates(events, [trip({ name: 'Paris', startDate: '2026-10-26' })]);
    expect(out.map((c) => [c.name, c.startDate, c.endDate])).toEqual([
      ['Lisbon', '2026-11-02', '2026-11-02'],
      ['Mum visiting', '2026-11-10', '2026-11-12'],
    ]);
  });
});

describe('insights', () => {
});
