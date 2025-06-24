import { addDays, countdownLabel, daysBetween, parseDay, toDayString, tripLength } from '../dates';

describe('dates', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 9, 19, 14, 0)); // Mon 19 Oct 2026, 2pm
  });
  afterEach(() => jest.useRealTimers());

  it('round-trips day strings without timezone drift', () => {
    expect(toDayString(parseDay('2026-03-08'))).toBe('2026-03-08');
  });

  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-10-30', 3)).toBe('2026-11-02');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('counts whole days, including across DST changes', () => {
    expect(daysBetween('2026-10-19', '2026-10-26')).toBe(7);
    expect(daysBetween('2026-03-07', '2026-03-09')).toBe(2);
    expect(daysBetween('2026-10-26', '2026-10-19')).toBe(-7);
  });

  it('counts both ends of a trip, minimum one day', () => {
    expect(tripLength('2026-10-26', '2026-10-29')).toBe(4);
    expect(tripLength('2026-10-26', '2026-10-26')).toBe(1);
    expect(tripLength('2026-10-29', '2026-10-26')).toBe(1);
  });

  it('labels the countdown', () => {
    expect(countdownLabel('2026-10-26')).toBe('in 7 days');
    expect(countdownLabel('2026-10-20')).toBe('tomorrow');
    expect(countdownLabel('2026-10-19')).toBe('today');
    expect(countdownLabel('2026-10-10')).toBe('underway');
  });
});
