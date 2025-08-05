import { today } from './dates';
import { newId } from './id';
import type { AppState, Bundle, Item } from './types';

type SeedItem = string | [name: string, opts: Partial<Omit<Item, 'id' | 'name'>>];

function bundle(name: string, emoji: string, color: string, items: SeedItem[]): Bundle {
  return {
    id: newId(),
    name,
    emoji,
    color,
    items: items.map((it) => {
      const [itemName, opts] = typeof it === 'string' ? [it, {}] : it;
      return { id: newId(), name: itemName, perDays: null, lastMinute: false, ...opts };
    }),
  };
}

/** Starter bundles so the app is useful from the first launch. */
export function seedState(): AppState {
  const leaving = bundle('Leaving the House', '🔑', '#F2A516', [
    'Keys',
    'Wallet',
    'Phone',
    'Earbuds',
    'Work badge',
  ]);

  return {
    bundles: [
      bundle('Hygiene Essentials', '🪥', '#3B9EFF', [
        ['Toothbrush', { lastMinute: true }],
        'Toothpaste',
        'Tongue scraper',
        'Floss',
        'Deodorant',
        'Face wash',
      ]),
      bundle('Shower Kit', '🧼', '#14B8C4', ['Body wash', 'Body scrub', 'Soap', 'Towel', 'Shampoo', 'Loofah']),
      bundle('Clothes', '👕', '#E5579B', [
        ['Underwear', { perDays: 1 }],
        ['Socks', { perDays: 1 }],
        ['T-shirts', { perDays: 2 }],
        'Pajamas',
        'Jacket',
      ]),
      bundle('Tech & Chargers', '🔌', '#5B4CF5', [
        ['Phone charger', { lastMinute: true }],
        'Power bank',
        'Headphones',
        'Travel adapter',
      ]),
      bundle('Documents', '🛂', '#22B07D', ['Passport / ID', 'Tickets', 'Hotel booking', 'Travel insurance']),
      leaving,
    ],
    trips: [],
    forgotten: [],
    shopping: [],
    profile: { passportExpiry: null, appearance: 'system', tempUnit: 'auto' },
    daily: {
      enabled: false,
      hour: 7,
      minute: 30,
      bundleId: leaving.id,
      checkedOn: today(),
      checked: {},
      notificationId: null,
    },
  };
}
