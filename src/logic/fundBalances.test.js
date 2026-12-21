import { balanceStatus, balanceCounts, filterBalances, sortBalances, groupBalances, formatMoney, balancesAsText } from './fundBalances';

const b = (player_name, current_balance, extra = {}) => ({ player_name, current_balance, days_played: 5, total_paid: 100, total_cost: 100, is_guest: false, ...extra });
const list = [
    b('Zed', -912.3, { days_played: 28 }), b('Ann', 49.61, { days_played: 29 }), b('Bob', 0.001), b('Cat', -25.83, { days_played: 2 }),
    b('Dan', 780.47, { days_played: 39 }), b('Gus', -31.67, { is_guest: true }),
];

test('classifies balances, treating fractions of a paisa as settled', () => {
    expect(balanceStatus(-0.01)).toBe('negative');
    expect(balanceStatus(0.004)).toBe('settled');
    expect(balanceStatus(10)).toBe('positive');
});

test('counts members by status and guests separately', () => {
    expect(balanceCounts(list)).toEqual({ all: 5, positive: 2, negative: 2, settled: 1, guests: 1 });
});

test('filters members by status or shows guests, then searches by name', () => {
    expect(filterBalances(list, 'all', '').map(x => x.player_name)).toEqual(['Zed', 'Ann', 'Bob', 'Cat', 'Dan']);
    expect(filterBalances(list, 'negative', '').map(x => x.player_name)).toEqual(['Zed', 'Cat']);
    expect(filterBalances(list, 'positive', '').map(x => x.player_name)).toEqual(['Ann', 'Dan']);
    expect(filterBalances(list, 'guests', '').map(x => x.player_name)).toEqual(['Gus']);
    expect(filterBalances(list, 'all', 'an').map(x => x.player_name)).toEqual(['Ann', 'Dan']);
});

test('sorts negative first by default, or by name, balance or sessions', () => {
    const members = filterBalances(list, 'all', '');
    expect(sortBalances(members, 'grouped').map(x => x.player_name)).toEqual(['Zed', 'Cat', 'Ann', 'Dan', 'Bob']);
    expect(sortBalances(members, 'name').map(x => x.player_name)).toEqual(['Ann', 'Bob', 'Cat', 'Dan', 'Zed']);
    expect(sortBalances(members, 'low').map(x => x.player_name)).toEqual(['Zed', 'Cat', 'Bob', 'Ann', 'Dan']);
    expect(sortBalances(members, 'high').map(x => x.player_name)).toEqual(['Dan', 'Ann', 'Bob', 'Cat', 'Zed']);
    expect(sortBalances(members, 'days').map(x => x.player_name)).toEqual(['Dan', 'Ann', 'Zed', 'Bob', 'Cat']);
});

test('groups a sorted list by status for section headings', () => {
    const groups = groupBalances(sortBalances(filterBalances(list, 'all', ''), 'grouped'));
    expect(groups.map(g => [g.status, g.rows.length])).toEqual([['negative', 2], ['positive', 2], ['settled', 1]]);
});

test('formats money with a sign and thousands separators', () => {
    expect(formatMoney(-912.3)).toBe('−৳912.30');
    expect(formatMoney(1431.06)).toBe('+৳1,431.06');
    expect(formatMoney(0.001)).toBe('৳0.00');
    expect(formatMoney(5739, { signed: false })).toBe('৳5,739.00');
});

test('turns a list into shareable text', () => {
    expect(balancesAsText([list[0], list[3]], 'Negative balances')).toBe('Saturday Smashers Fund · Negative balances\nZed: −৳912.30\nCat: −৳25.83');
});
