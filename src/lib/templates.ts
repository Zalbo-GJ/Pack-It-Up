import { itemKey } from './checklist';
import type { Bundle, TripType } from './types';

export type TripTemplate = {
  type: TripType;
  label: string;
  emoji: string;
  /** Bundles whose name contains one of these words are pre-selected. */
  bundleWords: string[];
  /** One-off items this kind of trip usually needs. */
  picks: string[];
};

export const TEMPLATES: TripTemplate[] = [
  {
    type: 'beach',
    label: 'Beach',
    emoji: '🏖️',
    bundleWords: ['hygiene', 'shower', 'clothes', 'tech', 'document'],
    picks: ['Swimsuit', 'Sunscreen', 'Sunglasses', 'Flip flops', 'Beach towel', 'Sun hat'],
  },
  {
    type: 'city',
    label: 'City break',
    emoji: '🏙️',
    bundleWords: ['hygiene', 'clothes', 'tech', 'document'],
    picks: ['Comfortable shoes', 'Day bag', 'Power bank', 'Reusable bottle', 'Umbrella'],
  },
  {
    type: 'business',
    label: 'Business',
    emoji: '💼',
    bundleWords: ['hygiene', 'clothes', 'tech', 'document'],
    picks: ['Laptop', 'Laptop charger', 'Business attire', 'Dress shoes', 'Notebook', 'Business cards'],
  },
  {
    type: 'camping',
    label: 'Camping',
    emoji: '⛺',
    bundleWords: ['hygiene', 'clothes', 'camping'],
    picks: ['Tent', 'Sleeping bag', 'Headlamp', 'Water bottle', 'Bug spray', 'First aid kit'],
  },
  {
    type: 'ski',
    label: 'Ski',
    emoji: '🎿',
    bundleWords: ['hygiene', 'shower', 'clothes', 'tech', 'document'],
    picks: ['Thermal layers', 'Ski gloves', 'Goggles', 'Neck warmer', 'Lip balm', 'Hand warmers'],
  },
];

export function templateFor(type: TripType | undefined): TripTemplate | undefined {
  return TEMPLATES.find((t) => t.type === type);
}

/** Bundle ids a template would pre-select from the user's own bundles. */
export function templateBundleIds(template: TripTemplate, bundles: Bundle[]): string[] {
  return bundles
    .filter((b) => template.bundleWords.some((w) => b.name.toLowerCase().includes(w)))
    .map((b) => b.id);
}

/**
 * Picks worth suggesting: the template's picks that aren't already covered by
 * the selected bundles or already added to the trip.
 */
export function suggestedPicks(
  template: TripTemplate,
  bundles: Bundle[],
  bundleIds: string[],
  extras: string[],
): string[] {
  const have = new Set<string>(extras.map(itemKey));
  for (const b of bundles) {
    if (bundleIds.includes(b.id)) b.items.forEach((i) => have.add(itemKey(i.name)));
  }
  return template.picks.filter((p) => !have.has(itemKey(p)));
}
