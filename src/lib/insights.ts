import { buildChecklist, itemKey } from './checklist';
import { today, tripLength } from './dates';
import type { AppState } from './types';

export type Insights = {
  tripsTaken: number;
  daysAway: number;
  itemsPacked: number;
  /** Items logged as forgotten more than once first. */
  mostForgotten: { name: string; times: number }[];
  /** Items left unused on at least two finished trips, worst first. */
  neverUsed: { name: string; unusedOn: number; packedOn: number; bundleIds: string[] }[];
};

/** Trips that are over — finished explicitly or simply past their end date. */
export function pastTrips(state: AppState, on = today()) {
  return state.trips.filter((t) => t.finishedOn || t.endDate < on);
}

export function computeInsights(state: AppState, on = today()): Insights {
  const past = pastTrips(state, on);

  const forgotCounts = new Map<string, { name: string; times: number }>();
  for (const f of state.forgotten) {
    const k = itemKey(f.name);
    const entry = forgotCounts.get(k) ?? { name: f.name, times: 0 };
    entry.times += 1;
    forgotCounts.set(k, entry);
  }

  // Only finished trips record what went unused.
  const finished = past.filter((t) => t.finishedOn);
  const usage = new Map<string, { name: string; unusedOn: number; packedOn: number }>();
  for (const trip of finished) {
    const unused = new Set(trip.unused ?? []);
    for (const e of buildChecklist(trip, state.bundles)) {
      const u = usage.get(e.key) ?? { name: e.name, unusedOn: 0, packedOn: 0 };
      u.packedOn += 1;
      if (unused.has(e.key)) u.unusedOn += 1;
      usage.set(e.key, u);
    }
  }

  return {
    tripsTaken: past.length,
    daysAway: past.reduce((n, t) => n + tripLength(t.startDate, t.endDate), 0),
    itemsPacked: past.reduce((n, t) => n + Object.values(t.packed).filter(Boolean).length, 0),
    mostForgotten: [...forgotCounts.values()].sort((a, b) => b.times - a.times || a.name.localeCompare(b.name)).slice(0, 5),
    neverUsed: [...usage.entries()]
      .filter(([, u]) => u.unusedOn >= 2)
      .map(([key, u]) => ({
        ...u,
        bundleIds: state.bundles.filter((b) => b.items.some((i) => itemKey(i.name) === key)).map((b) => b.id),
      }))
      .sort((a, b) => b.unusedOn / b.packedOn - a.unusedOn / a.packedOn || b.unusedOn - a.unusedOn)
      .slice(0, 5),
  };
}
