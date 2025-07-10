import type { Destination } from './types';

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
