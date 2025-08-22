import { buildChecklist, type ChecklistEntry } from './checklist';
import { today } from './dates';
import type { Bundle, Trip } from './types';

/** Things people most often leave in hotels and rentals. */
const EASY_TO_LEAVE = /charger|cable|adapter|plug|power bank|toothbrush|razor|shampoo|conditioner|body wash|soap|glasses|retainer|pillow|headphone|earbud|laptop|passport|keys?\b/i;

export function isUnderway(trip: Trip, on = today()): boolean {
  return !trip.finishedOn && trip.startDate <= on && trip.endDate >= on;
}

/** The trip has started (or ended) and isn't marked finished yet. */
export function canGoHome(trip: Trip, on = today()): boolean {
  return !trip.finishedOn && trip.startDate <= on;
}

export function isEasyToLeave(entry: ChecklistEntry): boolean {
  return entry.lastMinute || EASY_TO_LEAVE.test(entry.name);
}

/**
 * The repack list for the trip home: only what was packed on the way out,
 * easy-to-forget things first. `notPacked` lists what stayed home, so nobody
 * hunts for something they never brought. If nothing was ticked on the way
 * out, there's no record to go on, so everything is listed.
 */
export function returnChecklist(trip: Trip, bundles: Bundle[]) {
  const entries = buildChecklist(trip, bundles);
  const tracked = entries.some((e) => trip.packed[e.key]);
  const brought = tracked ? entries.filter((e) => trip.packed[e.key]) : entries;
  return {
    easy: brought.filter(isEasyToLeave),
    rest: brought.filter((e) => !isEasyToLeave(e)),
    notPacked: tracked ? entries.filter((e) => !trip.packed[e.key]) : [],
    tracked,
  };
}
