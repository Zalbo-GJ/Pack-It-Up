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

/** The repack list for the trip home: easy-to-forget things first. */
export function returnChecklist(trip: Trip, bundles: Bundle[]) {
  const entries = buildChecklist(trip, bundles);
  return {
    easy: entries.filter(isEasyToLeave),
    rest: entries.filter((e) => !isEasyToLeave(e)),
  };
}
