import { parseISODate, toISODate, formatShortDay, formatLongDate, formatFullDay, monthShort, dayOfMonth, monthYear } from './dates';

test('parses ISO dates as local calendar dates and back', () => {
    const d = parseISODate('2026-12-12');
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 11, 12]);
    expect(toISODate(d)).toBe('2026-12-12');
    expect(parseISODate('2026-12-12T08:30:00')).toEqual(d);
    expect(parseISODate('')).toBeNull();
    expect(parseISODate(null)).toBeNull();
});

test('formats dates the way members read them', () => {
    expect(formatShortDay('2026-12-12')).toBe('Sat 12 Dec');
    expect(formatLongDate('2026-12-05')).toBe('5 Dec 2026');
    expect(formatFullDay('2026-12-19')).toEqual({ weekday: 'Saturday', day: 19, month: 'December', year: 2026 });
    expect(monthShort('2026-11-28')).toBe('NOV');
    expect(dayOfMonth('2026-11-05')).toBe('05');
    expect(monthYear('2026-10-24')).toBe('October 2026');
});

test('returns an empty string for missing dates', () => {
    expect(formatShortDay(undefined)).toBe('');
    expect(formatLongDate('')).toBe('');
    expect(monthShort(null)).toBe('');
    expect(dayOfMonth(null)).toBe('');
    expect(monthYear(null)).toBe('');
    expect(formatFullDay(null)).toBeNull();
});
