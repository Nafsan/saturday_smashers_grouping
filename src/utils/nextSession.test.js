import { nextSession, countdownLabel } from './nextSession';

const today = new Date(2026, 11, 17); // Thursday 17 Dec 2026

test('uses the stored date while it is today or later', () => {
    expect(nextSession('2026-12-19', today)).toEqual({ iso: '2026-12-19', daysAway: 2 });
    expect(nextSession('2026-12-17', today)).toEqual({ iso: '2026-12-17', daysAway: 0 });
});

test('falls back to the coming Saturday when the stored date has passed or is missing', () => {
    expect(nextSession('2026-05-31', today)).toEqual({ iso: '2026-12-19', daysAway: 2 });
    expect(nextSession(null, today)).toEqual({ iso: '2026-12-19', daysAway: 2 });
});

test('on a Saturday with no future date, the next session is a week away', () => {
    expect(nextSession(null, new Date(2026, 11, 19))).toEqual({ iso: '2026-12-26', daysAway: 7 });
});

test('countdown labels read naturally', () => {
    expect(countdownLabel(0)).toBe('Today');
    expect(countdownLabel(1)).toBe('Tomorrow');
    expect(countdownLabel(5)).toBe('In 5 days');
});
