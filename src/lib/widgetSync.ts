import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import { buildChecklist } from './checklist';
import { addDays, daysBetween, parseDay, today } from './dates';
import type { AppState, Trip } from './types';
import { fetchForecast, FORECAST_DAYS, preferredUnit, summarizeForecast, unitFor, type WeatherSummary } from './weather';
import type { DepartureProps } from '../widgets/DepartureActivity';
import type { TripWidgetProps } from '../widgets/TripWidget';

/**
 * Widgets need a custom (EAS) build; Expo Go and the web don't have the
 * native module, so everything here quietly does nothing there.
 */
const available = Platform.OS !== 'web' && requireOptionalNativeModule('ExpoWidgets') != null;

function nextTrip(state: AppState): Trip | undefined {
  return [...state.trips]
    .filter((t) => !t.finishedOn && t.endDate >= today())
    .sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
}

/** "Oct 26 – 29", or "Oct 30 – Nov 2" across months. */
export function shortRange(start: string, end: string): string {
  const s = parseDay(start);
  const e = parseDay(end);
  const month = (d: Date) => d.toLocaleDateString('en-US', { month: 'short' });
  if (start === end) return `${month(s)} ${s.getDate()}`;
  return s.getMonth() === e.getMonth()
    ? `${month(s)} ${s.getDate()} – ${e.getDate()}`
    : `${month(s)} ${s.getDate()} – ${month(e)} ${e.getDate()}`;
}

/** Forecasts are cached per place and date range for a few hours. */
const WEATHER_TTL_MS = 3 * 60 * 60 * 1000;
const WEATHER_TIMEOUT_MS = 6000;
/** The last forecast shown, kept across launches for when the network is slow or offline. */
const LAST_WEATHER_KEY = 'pack-it-up/widget-weather/v1';
const weatherCache = new Map<string, { at: number; summary: WeatherSummary | null }>();

/** Weather for the part of the trip that's within forecast range, or null. */
export async function tripWeather(
  trip: Trip | undefined,
  unit: '°C' | '°F' = preferredUnit(),
  now = Date.now(),
): Promise<WeatherSummary | null> {
  const dest = trip?.destination;
  if (!trip || !dest) return null;
  const from = trip.startDate > today() ? trip.startDate : today();
  const lastDay = addDays(today(), FORECAST_DAYS - 1);
  const to = trip.endDate < lastDay ? trip.endDate : lastDay;
  if (from > to) return null;
  const key = `${dest.latitude},${dest.longitude},${from},${to},${unit}`;
  const cached = weatherCache.get(key);
  if (cached && now - cached.at < WEATHER_TTL_MS) return cached.summary;
  // A slow network must not hold the widget back: give up after a few seconds.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WEATHER_TIMEOUT_MS);
  try {
    const summary = summarizeForecast(await fetchForecast(dest, from, to, unit, controller.signal));
    weatherCache.set(key, { at: now, summary });
    AsyncStorage.setItem(LAST_WEATHER_KEY, JSON.stringify({ key, summary })).catch(() => {});
    return summary;
  } catch {
    if (cached) return cached.summary;
    const saved = await AsyncStorage.getItem(LAST_WEATHER_KEY).catch(() => null);
    const last = saved ? (JSON.parse(saved) as { key: string; summary: WeatherSummary | null }) : null;
    return last?.key === key ? last.summary : null;
  } finally {
    clearTimeout(timer);
  }
}

export function widgetProps(state: AppState, weather: WeatherSummary | null = null): TripWidgetProps {
  const trip = nextTrip(state);
  if (!trip) return { empty: true, name: '', dates: '', days: 0, packed: 0, total: 0, place: '', link: 'packitup://trip/edit' };
  const entries = buildChecklist(trip, state.bundles);
  const packed = entries.filter((e) => trip.packed[e.key]).length;
  // Counts only: item names stay inside the app.
  return {
    empty: false,
    name: trip.name,
    dates: shortRange(trip.startDate, trip.endDate),
    days: Math.max(0, daysBetween(today(), trip.startDate)),
    packed,
    total: entries.length,
    place: trip.destination?.name ?? '',
    link: `packitup://trip/${trip.id}`,
    // Omitted rather than null: widget props are stored in UserDefaults.
    ...(weather ? { weather: { symbol: weather.symbol, label: weather.label, hi: weather.hi, lo: weather.lo } } : {}),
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
    left: entries.filter((e) => e.lastMinute && !trip.packed[e.key]).length,
    packed: entries.filter((e) => trip.packed[e.key]).length,
    total: entries.length,
  };
}

let lastWidgetJson = '';
let redrawn = false;

/** Pushes the latest trip state to the widget and the departure-day card. */
export async function syncWidgets(state: AppState): Promise<void> {
  if (!available) return;
  try {
    // Loaded lazily so Expo Go never touches the native module.
    // On Android this resolves to TripWidget.android.tsx.
    const { default: TripWidget } = await import('../widgets/TripWidget');

    const strip = Platform.OS === 'android' ? (await import('../widgets/TripStrip.android')).default : null;

    // Importing the widgets saves this version's layouts; redraw once per launch so a
    // new design shows right after an app update, before any trip data changes.
    if (!redrawn) {
      redrawn = true;
      TripWidget.reload();
      strip?.reload();
    }

    const props = widgetProps(state, await tripWeather(nextTrip(state), unitFor(state.profile.tempUnit)));
    const json = JSON.stringify(props);
    if (json !== lastWidgetJson) {
      lastWidgetJson = json;
      TripWidget.updateSnapshot(props);
      // The slim one-row widget (Android only) shares the same props.
      strip?.updateSnapshot(props);
    }

    // Live Activities are iOS only.
    if (Platform.OS !== 'ios') return;
    const { default: DepartureActivity } = await import('../widgets/DepartureActivity');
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
