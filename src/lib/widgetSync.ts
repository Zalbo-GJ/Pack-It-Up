import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { buildChecklist } from './checklist';
import { daysBetween, today } from './dates';
import type { AppState, Trip } from './types';
import type { DepartureProps } from '../widgets/DepartureActivity';
import type { TripWidgetProps } from '../widgets/TripWidget';

/**
 * Widgets need a custom (EAS) build; Expo Go and the web don't have the
 * native module, so everything here quietly does nothing there.
 */
const available = Platform.OS === 'ios' && requireOptionalNativeModule('ExpoWidgets') != null;

function nextTrip(state: AppState): Trip | undefined {
  return [...state.trips]
    .filter((t) => !t.finishedOn && t.endDate >= today())
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
}

export function widgetProps(state: AppState): TripWidgetProps {
  const trip = nextTrip(state);
  if (!trip) return { empty: true, name: '', days: 0, packed: 0, total: 0, next: [] };
  const entries = buildChecklist(trip, state.bundles);
  const remaining = entries.filter((e) => !trip.packed[e.key]);
  return {
    empty: false,
    name: trip.name,
    days: Math.max(0, daysBetween(today(), trip.startDate)),
    packed: entries.length - remaining.length,
    total: entries.length,
    next: remaining.slice(0, 3).map((e) => e.name),
  };
}

/** Departure-day card: shown while a trip leaves today and isn't finished. */
export function departureProps(state: AppState): (DepartureProps & { tripId: string }) | null {
  const trip = nextTrip(state);
  if (!trip || trip.startDate !== today()) return null;
  const entries = buildChecklist(trip, state.bundles);
  return {
    tripId: trip.id,
    name: trip.name,
    items: entries.filter((e) => e.lastMinute && !trip.packed[e.key]).map((e) => e.name),
    packed: entries.filter((e) => trip.packed[e.key]).length,
    total: entries.length,
  };
}

let lastWidgetJson = '';

/** Pushes the latest trip state to the widget and the departure-day card. */
export async function syncWidgets(state: AppState): Promise<void> {
  if (!available) return;
  try {
    // Loaded lazily so Expo Go never touches the native module.
    const { default: TripWidget } = await import('../widgets/TripWidget');
    const { default: DepartureActivity } = await import('../widgets/DepartureActivity');

    const props = widgetProps(state);
    const json = JSON.stringify(props);
    if (json !== lastWidgetJson) {
      lastWidgetJson = json;
      TripWidget.updateSnapshot(props);
    }

    const departure = departureProps(state);
    const [activity] = DepartureActivity.getInstances();
    if (departure) {
      const { tripId, ...content } = departure;
      if (activity) await activity.update(content);
      else DepartureActivity.start(content, `packitup://trip/${tripId}`);
    } else if (activity) {
      await activity.end('default');
    }
  } catch {
    // A widget hiccup must never break the app.
  }
}
