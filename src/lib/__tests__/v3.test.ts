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

  it('lists only what was packed on the way out, and what stayed home', () => {
    const { bundles } = seedState();
    const hygiene = bundles[0];
    const [first, second, ...others] = hygiene.items.map((i) => i.name.toLowerCase());
    const t = trip({ bundleIds: [hygiene.id], packed: { [first]: true, [second]: true } });
    const { easy, rest, notPacked, tracked } = returnChecklist(t, bundles);
    expect(tracked).toBe(true);
    expect([...easy, ...rest].map((e) => e.key).sort()).toEqual([first, second].sort());
    expect(notPacked.map((e) => e.key)).toEqual(others);
  });

  it('lists everything when nothing was ticked on the way out', () => {
    const { bundles } = seedState();
    const t = trip({ bundleIds: [bundles[0].id] });
    const { easy, rest, notPacked, tracked } = returnChecklist(t, bundles);
    expect(tracked).toBe(false);
    expect(easy.length + rest.length).toBe(bundles[0].items.length);
    expect(notPacked).toEqual([]);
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
  it('counts trips and finds things packed but never used', () => {
    const base = seedState();
    const hygiene = base.bundles[0];
    const t1 = trip({ id: 'a', bundleIds: [hygiene.id], endDate: '2026-10-01', startDate: '2026-09-28', finishedOn: '2026-10-01', unused: ['floss', 'face wash'], packed: { floss: true, toothbrush: true } });
    const t2 = trip({ id: 'b', bundleIds: [hygiene.id], endDate: '2026-10-10', startDate: '2026-10-08', finishedOn: '2026-10-10', unused: ['floss'] });
    const state: AppState = {
      ...base,
      trips: [t1, t2, trip({ id: 'future', startDate: '2026-12-01', endDate: '2026-12-03' })],
      forgotten: [
        { id: '1', name: 'Charger', tripName: 'A', loggedOn: '2026-10-01', bundleId: null },
        { id: '2', name: 'charger', tripName: 'B', loggedOn: '2026-10-10', bundleId: null },
        { id: '3', name: 'Book', tripName: 'B', loggedOn: '2026-10-10', bundleId: null },
      ],
    };
    const i = computeInsights(state, '2026-10-21');
    expect(i.tripsTaken).toBe(2);
    expect(i.daysAway).toBe(7);
    expect(i.itemsPacked).toBe(2);
    expect(i.mostForgotten[0]).toEqual({ name: 'Charger', times: 2 });
    expect(i.neverUsed.map((n) => [n.name, n.unusedOn, n.packedOn])).toEqual([['Floss', 2, 2]]);
    expect(i.neverUsed[0].bundleIds).toEqual([hygiene.id]);
  });
});

describe('backup', () => {
  it('round-trips state and rejects other files', () => {
    const state = seedState();
    expect(parseBackup(makeBackup(state)).bundles).toHaveLength(state.bundles.length);
    expect(() => parseBackup('not json')).toThrow('isn’t a Pack It Up backup');
    expect(() => parseBackup('{"app":"other","state":{}}')).toThrow('isn’t a Pack It Up backup');
    expect(() => parseBackup('{"app":"pack-it-up","version":99,"state":{}}')).toThrow('newer version');
    expect(() => parseBackup('{"app":"pack-it-up","version":1,"state":{}}')).toThrow('looks damaged');
  });
});

describe('library', () => {
  it('has unique names and items in every bundle', () => {
    expect(new Set(LIBRARY.map((b) => b.name)).size).toBe(LIBRARY.length);
    for (const b of LIBRARY) expect(b.items.length).toBeGreaterThan(3);
  });
});
