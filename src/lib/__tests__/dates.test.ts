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
});
