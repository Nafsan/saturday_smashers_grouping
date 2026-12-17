import { playerSlug, findPlayerBySlug, initials } from './playerSlug';

test('makes URL-safe slugs, including names with dots and spaces', () => {
    expect(playerSlug('A R Fahim')).toBe('a-r-fahim');
    expect(playerSlug('S. M. Imam Hasan')).toBe('s-m-imam-hasan');
    expect(playerSlug('  Dipro ')).toBe('dipro');
});

test('finds a player name by slug', () => {
    const names = ['Dipro', 'S. M. Imam Hasan'];
    expect(findPlayerBySlug(names, 's-m-imam-hasan')).toBe('S. M. Imam Hasan');
    expect(findPlayerBySlug(names, 'nobody')).toBeNull();
});

test('initials use two words, or the first two letters of a single name', () => {
    expect(initials('A R Fahim')).toBe('AR');
    expect(initials('Dipro')).toBe('DI');
    expect(initials('S. M. Imam Hasan')).toBe('SM');
    expect(initials('')).toBe('');
});
