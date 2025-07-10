import { describeWeather, preferredUnit, weatherSuggestions, type DayForecast } from '../weather';

const day = (overrides: Partial<DayForecast>): DayForecast => ({
  date: '2026-10-26',
  min: 15,
  max: 22,
  rain: 10,
  uv: 3,
  code: 1,
  ...overrides,
});
const items = (days: DayForecast[], unit: '°C' | '°F' = '°C') =>
  weatherSuggestions({ days, unit }).map((s) => s.item);

describe('weatherSuggestions', () => {
  it('suggests nothing for mild, dry weather', () => {
    expect(items([day({}), day({})])).toEqual([]);
  });

  it('suggests rain gear and counts wet days', () => {
    const s = weatherSuggestions({ days: [day({ rain: 70 }), day({ rain: 55 }), day({})], unit: '°C' });
    expect(s.map((x) => x.item)).toEqual(['Umbrella', 'Rain jacket']);
    expect(s[0].reason).toBe('Rain likely on 2 days');
  });
});
