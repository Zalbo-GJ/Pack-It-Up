import type { Destination, TempUnitPref } from './types';

/**
 * Weather via Open-Meteo: free, no API key, no account.
 * Forecasts reach ~16 days ahead; further out we say so instead of guessing.
 */
export const FORECAST_DAYS = 16;

export type Place = Destination & { id: number };

export type DayForecast = {
  date: string;
  min: number;
  max: number;
  /** Highest chance of rain that day, 0–100. */
  rain: number;
  uv: number;
  code: number;
};

export type Forecast = { days: DayForecast[]; unit: '°C' | '°F' };

export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const json = (await res.json()) as {
    results?: { id: number; name: string; latitude: number; longitude: number; admin1?: string; country?: string }[];
  };
  return (json.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    detail: [r.admin1, r.country].filter(Boolean).join(', '),
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

/** Fahrenheit for the US locale, Celsius everywhere else. */
export function preferredUnit(locale = Intl.DateTimeFormat().resolvedOptions().locale): '°C' | '°F' {
  return /[-_]US$/i.test(locale) ? '°F' : '°C';
}

/** The unit to show for a temperature setting. */
export function unitFor(pref: TempUnitPref): '°C' | '°F' {
  return pref === 'auto' ? preferredUnit() : pref === 'F' ? '°F' : '°C';
}

export async function fetchForecast(
  place: Destination,
  startDate: string,
  endDate: string,
  unit: '°C' | '°F' = preferredUnit(),
  signal?: AbortSignal,
): Promise<Forecast> {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,weather_code',
    timezone: 'auto',
    start_date: startDate,
    end_date: endDate,
    temperature_unit: unit === '°F' ? 'fahrenheit' : 'celsius',
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal });
  if (!res.ok) throw new Error(`Forecast failed (${res.status})`);
  const json = (await res.json()) as {
    daily: {
      time: string[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_probability_max: (number | null)[];
      uv_index_max: (number | null)[];
      weather_code: number[];
    };
  };
  const d = json.daily;
  return {
    unit,
    days: d.time.map((date, i) => ({
      date,
      min: Math.round(d.temperature_2m_min[i]),
      max: Math.round(d.temperature_2m_max[i]),
      rain: d.precipitation_probability_max[i] ?? 0,
      uv: d.uv_index_max[i] ?? 0,
      code: d.weather_code[i],
    })),
  };
}

export type WeatherSuggestion = { item: string; reason: string };

const toC = (t: number, unit: '°C' | '°F') => (unit === '°F' ? ((t - 32) * 5) / 9 : t);

/** Items worth packing given the forecast. Thresholds are in °C. */
export function weatherSuggestions(forecast: Forecast): WeatherSuggestion[] {
  const { days, unit } = forecast;
  if (days.length === 0) return [];
  const coldest = Math.min(...days.map((d) => toC(d.min, unit)));
  const hottest = Math.max(...days.map((d) => toC(d.max, unit)));
  const wetDays = days.filter((d) => d.rain >= 50).length;
  const maxUv = Math.max(...days.map((d) => d.uv));
  // 71–77 snow, 85–86 snow showers; 80–82 in between are rain showers.
  const snowy = days.some((d) => (d.code >= 71 && d.code <= 77) || d.code === 85 || d.code === 86);

  const out: WeatherSuggestion[] = [];
  if (wetDays > 0) {
    const why = `Rain likely on ${wetDays} ${wetDays === 1 ? 'day' : 'days'}`;
    out.push({ item: 'Umbrella', reason: why }, { item: 'Rain jacket', reason: why });
  }
  if (snowy) out.push({ item: 'Waterproof boots', reason: 'Snow in the forecast' });
  if (coldest <= 5) {
    out.push({ item: 'Warm coat', reason: 'Lows near freezing' }, { item: 'Gloves', reason: 'Lows near freezing' });
  } else if (coldest <= 12) {
    out.push({ item: 'Warm layer', reason: 'Cool evenings' });
  }
  if (hottest >= 27) {
    out.push({ item: 'Sunglasses', reason: 'Hot days ahead' }, { item: 'Sun hat', reason: 'Hot days ahead' });
  }
  if (maxUv >= 6 || hottest >= 27) out.push({ item: 'Sunscreen', reason: `UV up to ${Math.round(maxUv)}` });
  return out;
}

/** Short words for Open-Meteo's WMO weather codes. */
export function describeWeather(code: number): { label: string; emoji: string } {
  if (code === 0) return { label: 'Clear', emoji: '☀️' };
  if (code <= 2) return { label: 'Partly cloudy', emoji: '⛅' };
  if (code === 3) return { label: 'Cloudy', emoji: '☁️' };
  if (code <= 48) return { label: 'Fog', emoji: '🌫️' };
  if (code <= 67 || (code >= 80 && code <= 82)) return { label: 'Rain', emoji: '🌧️' };
  if (code <= 86) return { label: 'Snow', emoji: '❄️' };
  return { label: 'Storms', emoji: '⛈️' };
}

/** SF Symbol for an Open-Meteo weather code (used by the iOS widget). */
export function weatherSymbol(code: number): string {
  if (code === 0) return 'sun.max.fill';
  if (code <= 2) return 'cloud.sun.fill';
  if (code === 3) return 'cloud.fill';
  if (code <= 48) return 'cloud.fog.fill';
  if (code <= 67 || (code >= 80 && code <= 82)) return 'cloud.rain.fill';
  if (code <= 86) return 'cloud.snow.fill';
  return 'cloud.bolt.rain.fill';
}

export type WeatherSummary = { symbol: string; label: string; hi: number; lo: number; unit: '°C' | '°F' };

/** One line of weather for a whole trip: the first day's sky, the trip's high and low. */
export function summarizeForecast(forecast: Forecast): WeatherSummary | null {
  const { days, unit } = forecast;
  if (days.length === 0) return null;
  const first = days[0];
  return {
    symbol: weatherSymbol(first.code),
    label: describeWeather(first.code).label,
    hi: Math.max(...days.map((d) => d.max)),
    lo: Math.min(...days.map((d) => d.min)),
    unit,
  };
}
