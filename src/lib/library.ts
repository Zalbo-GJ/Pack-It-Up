import type { Item } from './types';

export type LibraryBundle = {
  name: string;
  emoji: string;
  description: string;
  items: (string | [string, Partial<Omit<Item, 'id' | 'name'>>])[];
};

/** Ready-made bundles to add with one tap. */
export const LIBRARY: LibraryBundle[] = [
  {
    name: 'Baby & Newborn',
    emoji: '👶',
    description: 'Feeding, changing and sleeping',
    items: [['Diapers', { perDays: 1 }], 'Wipes', 'Diaper cream', 'Bottles', 'Formula', 'Pacifier', 'Burp cloths', ['Baby outfits', { perDays: 1 }], 'Swaddle', 'Baby carrier'],
  },
  {
    name: 'Gym Bag',
    emoji: '🏋️',
    description: 'Workout clothes and post-gym fresh-up',
    items: ['Workout clothes', 'Trainers', 'Water bottle', 'Towel', 'Headphones', 'Deodorant', 'Lock'],
  },
  {
    name: 'Festival',
    emoji: '🎪',
    description: 'Camping at a festival',
    items: ['Tickets', 'Tent', 'Sleeping bag', 'Rain poncho', 'Wellies', 'Power bank', 'Earplugs', 'Sunscreen', 'Wet wipes', 'Cash'],
  },
  {
    name: 'Business Travel',
    emoji: '💼',
    description: 'Look sharp, stay charged',
    items: ['Laptop', ['Laptop charger', { lastMinute: true }], 'Business attire', 'Dress shoes', 'Notebook', 'Business cards', 'Lint roller'],
  },
  {
    name: 'Ski & Snow',
    emoji: '🎿',
    description: 'Layers for the slopes',
    items: ['Ski jacket', 'Ski pants', ['Thermal layers', { perDays: 2 }], 'Gloves', 'Goggles', 'Helmet', 'Neck warmer', 'Lip balm', 'Hand warmers'],
  },
  {
    name: 'First Aid & Meds',
    emoji: '💊',
    description: 'Just in case',
    items: [['Prescription meds', { lastMinute: true }], 'Painkillers', 'Plasters', 'Antiseptic', 'Allergy tablets', 'Rehydration salts', 'Motion sickness tablets'],
  },
  {
    name: 'Pet Travel',
    emoji: '🐶',
    description: 'For four-legged travel buddies',
    items: ['Pet food', 'Bowls', 'Leash', 'Poop bags', 'Bed or blanket', 'Toys', 'Vaccination records'],
  },
  {
    name: 'Beach Day',
    emoji: '🏖️',
    description: 'Sun, sand and sea',
    items: ['Swimsuit', 'Beach towel', 'Sunscreen', 'Sunglasses', 'Sun hat', 'Flip flops', 'Water bottle'],
  },
];
