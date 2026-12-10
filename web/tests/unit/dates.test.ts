import {
  addDays,
  addMonths,
  daysInMonth,
  isFuture,
  isValidDay,
  today,
} from '../../src/domain/dates';

describe('dates', () => {
  it('formats today as a local YYYY-MM-DD date', () => {
    expect(today(new Date(2026, 11, 10, 23, 59))).toBe('2026-12-10');
  });
  it('moves across month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
  it('detects future days and invalid dates', () => {
    const now = new Date(2026, 11, 10);
    expect(isFuture('2026-12-11', now)).toBe(true);
    expect(isFuture('2026-12-10', now)).toBe(false);
    expect(isValidDay('2026-02-30')).toBe(false);
    expect(isValidDay('nope')).toBe(false);
  });
  it('lists the days of a month', () => {
    expect(daysInMonth('2028-02')).toHaveLength(29);
  });
});
