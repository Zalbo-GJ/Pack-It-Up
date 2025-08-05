import { describeWeather, preferredUnit, summarizeForecast, unitFor, weatherSuggestions, weatherSymbol, type DayForecast } from '../weather';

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

  it('suggests boots for snow but not for rain showers', () => {
    expect(items([day({ code: 73 })])).toEqual(['Waterproof boots']);
    expect(items([day({ code: 85 })])).toEqual(['Waterproof boots']);
    expect(items([day({ code: 81 })])).toEqual([]);
  });

  it('suggests warm things for cold trips and a layer for cool ones', () => {
    expect(items([day({ min: 2 })])).toEqual(['Warm coat', 'Gloves']);
    expect(items([day({ min: 10 })])).toEqual(['Warm layer']);
  });

  it('suggests sun protection for heat or high UV, in either unit', () => {
    expect(items([day({ max: 31 })])).toEqual(['Sunglasses', 'Sun hat', 'Sunscreen']);
    expect(items([day({ max: 88, min: 70 })], '°F')).toEqual(['Sunglasses', 'Sun hat', 'Sunscreen']);
    expect(items([day({ uv: 8 })])).toEqual(['Sunscreen']);
  });

  it('suggests boots when snow is forecast', () => {
    expect(items([day({ code: 73, min: -4, max: 1 })])).toEqual(['Waterproof boots', 'Warm coat', 'Gloves']);
  });
});

describe('helpers', () => {
  it('uses Fahrenheit only for US locales', () => {
    expect(preferredUnit('en-US')).toBe('°F');
    expect(preferredUnit('en-GB')).toBe('°C');
    expect(preferredUnit('am-ET')).toBe('°C');
  });

  it('lets the setting override the region', () => {
    expect(unitFor('C')).toBe('°C');
    expect(unitFor('F')).toBe('°F');
    expect(unitFor('auto')).toBe(preferredUnit());
  });

  it('describes weather codes', () => {
    expect(describeWeather(0).label).toBe('Clear');
    expect(describeWeather(63).label).toBe('Rain');
    expect(describeWeather(75).label).toBe('Snow');
  });
});

describe('widget weather', () => {
  it('summarizes a trip as the first day’s sky and the overall high and low', () => {
    const s = summarizeForecast({ unit: '°C', days: [day({ code: 63, max: 21, min: 14 }), day({ code: 0, max: 25, min: 12 })] });
    expect(s).toEqual({ symbol: 'cloud.rain.fill', label: 'Rain', hi: 25, lo: 12, unit: '°C' });
    expect(summarizeForecast({ unit: '°C', days: [] })).toBeNull();
  });

  it('maps weather codes to SF Symbols', () => {
    expect(weatherSymbol(0)).toBe('sun.max.fill');
    expect(weatherSymbol(2)).toBe('cloud.sun.fill');
    expect(weatherSymbol(75)).toBe('cloud.snow.fill');
    expect(weatherSymbol(95)).toBe('cloud.bolt.rain.fill');
  });
});
