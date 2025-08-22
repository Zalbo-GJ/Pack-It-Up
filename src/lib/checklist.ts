import { tripLength } from './dates';
import type { Bundle, Item, Trip } from './types';

export type ChecklistEntry = {
  key: string;
  name: string;
  /** How many to pack: this trip's own amount if set, else the bundle's. */
  quantity: number;
  /** The amount the bundles ask for, before any change for this trip. */
  defaultQuantity: number;
  lastMinute: boolean;
  /** The first bundle the item comes from — it's listed under that one. */
  bundleId: string;
  /** Names of the bundles this item comes from. */
  sources: string[];
};

export const itemKey = (name: string) => name.trim().toLowerCase();

/** Group id and source label for items added to a single trip. */
export const EXTRAS_ID = 'extras';
export const EXTRAS_LABEL = 'Just for this trip';

/**
 * Merges every bundle on the trip into one list. An item that appears in
 * several bundles (e.g. a towel in "Shower Kit" and "Beach Day") shows once,
 * with the largest quantity any bundle asks for.
 */
export function buildChecklist(trip: Trip, bundles: Bundle[]): ChecklistEntry[] {
  const days = tripLength(trip.startDate, trip.endDate);
  const byKey = new Map<string, ChecklistEntry>();

  const sources: { id: string; name: string; items: Item[] }[] = [];
  for (const bundleId of trip.bundleIds) {
    const bundle = bundles.find((b) => b.id === bundleId);
    if (bundle) sources.push(bundle);
  }
  if (trip.extras?.length) sources.push({ id: EXTRAS_ID, name: EXTRAS_LABEL, items: trip.extras });

  for (const bundle of sources) {
    for (const item of bundle.items) {
      const key = itemKey(item.name);
      if (!key) continue;
      const quantity = item.perDays ? Math.ceil(days / item.perDays) : Math.max(1, item.count ?? 1);
      const existing = byKey.get(key);
      if (existing) {
        existing.quantity = Math.max(existing.quantity, quantity);
        existing.defaultQuantity = existing.quantity;
        existing.lastMinute ||= item.lastMinute;
        if (!existing.sources.includes(bundle.name)) existing.sources.push(bundle.name);
      } else {
        byKey.set(key, {
          key,
          name: item.name.trim(),
          quantity,
          defaultQuantity: quantity,
          lastMinute: item.lastMinute,
          bundleId: bundle.id,
          sources: [bundle.name],
        });
      }
    }
  }

  const entries = [...byKey.values()];
  for (const e of entries) {
    const own = trip.quantities?.[e.key];
    if (own) e.quantity = own;
  }
  return entries;
}

/** Amounts people can set for one item on a trip. */
export const MAX_QUANTITY = 99;

export function packedProgress(trip: Trip, bundles: Bundle[]) {
  const entries = buildChecklist(trip, bundles);
  const done = entries.filter((e) => trip.packed[e.key]).length;
  return { done, total: entries.length };
}
