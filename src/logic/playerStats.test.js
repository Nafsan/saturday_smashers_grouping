import {
    PLAYER_CATEGORIES, computeStatistics, playerCategory, ACHIEVEMENTS, cupPlateSplit,
    trendData, compareData, videoAgeHours, sortVideosByAge,
} from './playerStats';

const KEYS = [null, 'cupChampion', 'cupRunnerUp', 'cupSemiFinalist', 'cupQuarterFinalist', 'plateChampion', 'plateRunnerUp', 'plateSemiFinalist', 'plateQuarterFinalist'];
/** Statistics from ratings listed newest first. */
const stats = (ratings) => {
    const s = Object.fromEntries(KEYS.slice(1).map(k => [k, 0]));
    ratings.forEach(r => { s[KEYS[r]] += 1; });
    return { ...s, totalTournaments: ratings.length, ranks: ratings.map((rating, i) => ({ date: `2026-01-${String(30 - i).padStart(2, '0')}`, rank: rating, rating })) };
};
const category = (ratings) => playerCategory(stats(ratings), () => 0).id;

describe('computeStatistics', () => {
    const history = [
        { date: '2026-11-28', ranks: [{ rank: 1, rating: 1, players: ['Ann'] }] },
        { date: '2026-12-12', ranks: [{ rank: 7, rating: 5, players: ['Ann'] }, { rank: 1, rating: 1, players: ['Bob'] }] },
        { date: '2026-12-05', ranks: [] },
    ];
    test('counts Cup and Plate placings newest first', () => {
        const s = computeStatistics(history, 'Ann');
        expect(s).toMatchObject({ totalTournaments: 2, cupChampion: 1, plateChampion: 1 });
        expect(s.ranks).toEqual([{ date: '2026-12-12', rank: 7, rating: 5 }, { date: '2026-11-28', rank: 1, rating: 1 }]);
    });
    test('players with no results have empty statistics', () => {
        expect(computeStatistics(history, 'Nobody')).toMatchObject({ totalTournaments: 0, ranks: [] });
    });
});

describe('playerCategory', () => {
    test('picks one of the category’s statements', () => {
        const c = playerCategory(stats([1, 1, 1]), () => 0.99);
        expect(c.name).toBe('Developing Talent');
        expect(c.selectedStatement).toBe(c.statements[c.statements.length - 1]);
        expect(playerCategory(stats([]))).toBeNull();
        expect(playerCategory(null)).toBeNull();
    });

    test.each([
        ['developing_talent', [1, 2]],
        ['tournament_veteran', Array(15).fill(4)],
        ['consistent_champion', [1, 2, 1, 4, 1]],
        ['rising_star', [3, 3, 3, 3, 3, 5, 6, 6, 6, 6]],
        ['comeback_king', [5, 5, 5, 5, 5, 8, 8, 8, 8, 8]],
        ['plate_warrior', [5, 5, 5, 6, 7, 8, 8]],
        ['plate_specialist', [6, 6, 6, 7, 7, 8, 8]],
        ['cup_contender', [3, 3, 3, 4, 4, 2, 4]],
        ['cup_regular', [4, 4, 4, 4, 4, 3, 2]],
        ['versatile_performer', [2, 4, 6, 6, 4, 4, 6, 6]],
        ['underdog_hero', [1, 4, 4, 4, 8, 8]],
        ['wildcard', [3, 3, 4, 4, 8, 8]],
        ['steady_eddie', [4, 4, 4, 4, 5, 5]],
        ['balanced_competitor', [8, 6, 4, 4, 3, 3]],
    ])('%s', (id, ratings) => {
        expect(category(ratings)).toBe(id);
    });

    test('clutch performer when recent form beats the long-term average', () => {
        expect(category([3, 3, 4, 4, 6, 8])).toBe('clutch_performer');
    });

    test('every category has a name and statements', () => {
        PLAYER_CATEGORIES.categories.forEach(c => {
            expect(c.name).toBeTruthy();
            expect(c.statements.length).toBeGreaterThan(0);
        });
    });
});

test('achievements cover all eight placings and the Cup/Plate split adds up', () => {
    expect(ACHIEVEMENTS.map(a => a.key)).toEqual(KEYS.slice(1));
    expect(cupPlateSplit(stats([1, 2, 5, 6, 7]))).toEqual({ cup: 2, plate: 3 });
});

test('trendData returns the chosen window oldest first', () => {
    const s = stats([1, 2, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4]);
    expect(trendData(s, '10')).toHaveLength(10);
    expect(trendData(s, '10')[9]).toEqual({ date: '2026-01-30', rating: 1 });
    expect(trendData(s, 'all')).toHaveLength(12);
});

test('compareData maps each player’s rank per tournament', () => {
    const history = [
        { date: '2026-12-12', ranks: [{ rank: 1, players: ['Ann'] }, { rank: 2, players: ['Bob'] }] },
        { date: '2026-12-05', ranks: [{ rank: 3, players: ['Ann'] }] },
        { date: '2026-11-28' },
    ];
    expect(compareData(history, 'all')).toEqual([
        { date: '2026-11-28' },
        { date: '2026-12-05', Ann: 3 },
        { date: '2026-12-12', Ann: 1, Bob: 2 },
    ]);
    expect(compareData(history, '10')).toHaveLength(3);
});

test('videos sort newest first; unknown ages go last', () => {
    expect(videoAgeHours('2 days ago')).toBe(48);
    expect(videoAgeHours('1 year ago')).toBe(8760);
    expect(videoAgeHours('3 minutes ago')).toBe(0.05);
    expect(videoAgeHours('soon')).toBe(Infinity);
    expect(videoAgeHours(null)).toBe(Infinity);
    const vids = [{ id: 'a', publishedTime: '1 year ago' }, { id: 'b', publishedTime: null }, { id: 'c', publishedTime: '2 weeks ago' }];
    expect(sortVideosByAge(vids).map(v => v.id)).toEqual(['c', 'a', 'b']);
});
