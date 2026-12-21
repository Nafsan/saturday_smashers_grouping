import { buildRankingTable, playerBreakdown, rankMovement } from './rankingTable';

const t = (date, groups, official = true) => ({ id: date, date, is_official: official, ranks: groups.map(([rating, players]) => ({ rank: rating, rating, players })) });

const history = [
    t('2026-12-12', [[1, ['Ann']], [2, ['Bob']], [3, ['Cat']]]),
    t('2026-12-05', [[1, ['Bob']], [2, ['Ann']], [3, ['Dan']]]),
    t('2026-11-28', [[1, ['Cat']], [2, ['Ann', 'Bob']]]),
    t('2026-11-21', [[1, ['Zed']]], false),
];
const players = [
    { name: 'Ann', is_guest: false }, { name: 'Bob', is_guest: false }, { name: 'Cat', is_guest: false },
    { name: 'Dan', is_guest: false }, { name: 'Eve', is_guest: false }, { name: 'Gus', is_guest: true },
];

describe('buildRankingTable', () => {
    const table = buildRankingTable(history, players);

    test('splits players into ranked, new, inactive and guests', () => {
        expect(table.ranked.map(p => p.name)).toEqual(['Ann', 'Bob', 'Cat']);
        expect(table.newPlayers.map(p => p.name)).toEqual(['Dan']);
        expect(table.inactive.map(p => p.name)).toEqual(['Eve']);
        expect(table.guests.map(p => p.name)).toEqual(['Gus']);
        expect(table.ranked.map(p => p.rank)).toEqual([1, 2, 3]);
    });

    test('explains how ties on the average were broken', () => {
        const [ann, bob, cat] = table.ranked;
        expect(ann.average).toBeCloseTo(bob.average);
        expect(ann.isTied).toBe(true);
        expect(ann.tieInfo).toMatch(/^Ranked above Bob due to having a lower Weighted Average/);
        expect(bob.tieInfo).toMatch(/^Ranked below Ann due to having a higher Weighted Average/);
        expect(cat.isTied).toBe(false);
        expect(cat.tieInfo).toBe('');
    });

    test('accepts plain name lists as well as player objects', () => {
        expect(buildRankingTable(history, ['Ann', 'Bob']).ranked.map(p => p.name)).toEqual(['Ann', 'Bob']);
    });
});

describe('tie explanations for deeper tiebreakers', () => {
    const tied = (name, extra) => ({ name, average: 2, weightedAverage: 2, bestRating: 1, playedCount: 3, ...extra });
    const reason = (a, b) => buildRankingTable([], [], () => [a, b]).ranked.map(p => p.tieInfo);

    test('best performance, attendance and alphabetical order', () => {
        expect(reason(tied('A'), tied('B', { bestRating: 2 }))[0]).toBe('Ranked above B due to better Best Performance (#1 vs #2)');
        expect(reason(tied('A'), tied('B', { bestRating: 2 }))[1]).toBe('Ranked below A due to lower Best Performance (#2 vs #1)');
        expect(reason(tied('A', { playedCount: 4 }), tied('B'))[0]).toBe('Ranked above B due to higher Attendance (4 vs 3 games)');
        expect(reason(tied('A', { playedCount: 4 }), tied('B'))[1]).toBe('Ranked below A due to lower Attendance (3 vs 4 games)');
        expect(reason(tied('A'), tied('B'))).toEqual(['Ranked above B due to alphabetical order', 'Ranked below A due to alphabetical order']);
    });
});

test('playerBreakdown lists a player’s tournaments newest first', () => {
    expect(playerBreakdown(history, 'Ann')).toEqual([
        { date: '2026-12-12', rank: 1, rating: 1 },
        { date: '2026-12-05', rank: 2, rating: 2 },
        { date: '2026-11-28', rank: 2, rating: 2 },
    ]);
});

test('rankMovement compares with the table before the latest official tournament', () => {
    const moves = rankMovement(history, players);
    expect(moves.get('Ann')).toBe(1); // was 2nd, now 1st
    expect(moves.get('Bob')).toBe(-1);
    expect(moves.get('Cat')).toBe('new'); // one result before, so not ranked yet
    expect(rankMovement([], players).size).toBe(0);
});

test('a player new to the ranked list has no previous position', () => {
    const h = [t('2026-12-12', [[1, ['Dan']], [2, ['Ann']]]), ...history.slice(1)];
    expect(rankMovement(h, players).get('Dan')).toBe('new');
});
