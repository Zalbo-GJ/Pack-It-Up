import { buildChecklist, itemKey, packedProgress } from '../checklist';
import type { Bundle, Item, Trip } from '../types';

let id = 0;
const item = (name: string, opts: Partial<Item> = {}): Item => ({
  id: `i${++id}`,
  name,
  perDays: null,
  lastMinute: false,
  ...opts,
});
const bundle = (bid: string, name: string, items: Item[]): Bundle => ({ id: bid, name, emoji: '📦', items });
const trip = (overrides: Partial<Trip> = {}): Trip => ({
  id: 't1',
  name: 'Trip',
  startDate: '2026-10-26',
  endDate: '2026-10-29', // 4 days
  bundleIds: ['shower', 'beach'],
  reminderDays: [],
  packed: {},
  notificationIds: [],
  ...overrides,
});

const bundles = [
  bundle('shower', 'Shower Kit', [item('Towel'), item('Soap'), item('Shampoo', { lastMinute: true })]),
  bundle('beach', 'Beach Day', [item(' towel ', { perDays: 2 }), item('Sunscreen'), item('   ')]),
  bundle('clothes', 'Clothes', [item('Socks', { perDays: 1 })]),
];

describe('buildChecklist', () => {
  it('merges items that appear in several bundles into one entry', () => {
    const list = buildChecklist(trip(), bundles);
    const towels = list.filter((e) => e.key === 'towel');
    expect(towels).toHaveLength(1);
    expect(towels[0]).toMatchObject({ name: 'Towel', bundleId: 'shower', sources: ['Shower Kit', 'Beach Day'] });
  });

  it('keeps the largest quantity any bundle asks for', () => {
    const towel = buildChecklist(trip(), bundles).find((e) => e.key === 'towel');
    expect(towel?.quantity).toBe(2); // 1 per 2 days over 4 days
  });

  it('scales per-day items with trip length, rounding up', () => {
    const socks = buildChecklist(trip({ bundleIds: ['clothes'] }), bundles)[0];
    expect(socks.quantity).toBe(4);
    const threeDays = buildChecklist(trip({ bundleIds: ['beach'], endDate: '2026-10-28' }), bundles);
    expect(threeDays.find((e) => e.key === 'towel')?.quantity).toBe(2); // ceil(3 / 2)
  });

  it('packs a set amount when the item has one', () => {
    const shirts = bundle('tops', 'Tops', [item('T-shirt', { count: 3 }), item('Hat', { count: 0 })]);
    const list = buildChecklist(trip({ bundleIds: ['tops'] }), [shirts]);
    expect(list.map((e) => e.quantity)).toEqual([3, 1]); // 0 or missing means one
  });

  it('uses this trip’s own amount over the bundle’s, and remembers the default', () => {
    const socks = buildChecklist(trip({ bundleIds: ['clothes'], quantities: { socks: 6 } }), bundles)[0];
    expect(socks).toMatchObject({ quantity: 6, defaultQuantity: 4 });
  });

  it('marks last-minute items and skips blank names and missing bundles', () => {
    const list = buildChecklist(trip({ bundleIds: ['shower', 'beach', 'deleted'] }), bundles);
    expect(list.find((e) => e.key === 'shampoo')?.lastMinute).toBe(true);
    expect(list.map((e) => e.key)).toEqual(['towel', 'soap', 'shampoo', 'sunscreen']);
  });
});

describe('trip extras', () => {
  it('adds one-off items as their own group and merges duplicates with bundles', () => {
    const t = trip({ bundleIds: ['shower'], extras: [item('Swimsuit'), item('towel')] });
    const list = buildChecklist(t, bundles);
    expect(list.find((e) => e.key === 'swimsuit')).toMatchObject({ bundleId: 'extras', sources: ['Just for this trip'] });
    expect(list.filter((e) => e.key === 'towel')).toHaveLength(1);
  });
});

describe('packedProgress', () => {
  it('counts packed entries against the merged list', () => {
    const t = trip({ packed: { towel: true, sunscreen: true, ghost: true } });
    expect(packedProgress(t, bundles)).toEqual({ done: 2, total: 4 });
  });
});

describe('itemKey', () => {
  it('ignores case and surrounding spaces', () => {
    expect(itemKey('  Phone Charger ')).toBe('phone charger');
  });
});
