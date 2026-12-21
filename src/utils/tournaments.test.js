import { sortByDateDesc, latestOfficial, turnout, hasVideos, tournamentTitle, tournamentSubtitle, RATING_TITLES, podium, tournamentNumber } from './tournaments';

const official = { id: 'a', date: '2026-12-12', is_official: true, ranks: [
    { rank: 1, rating: 1, players: ['A R Fahim'] }, { rank: 2, rating: 2, players: ['Hasan'] },
    { rank: 3, rating: 3, players: ['Sameen', 'Abdullah Fahim'] }, { rank: 5, rating: 4, players: ['Ahsan'] },
] };
const friendly = { id: 'b', date: '2026-12-05', is_official: false, ranks: [], playlist_url: 'https://youtube.com/playlist?list=x' };
const teams = { id: 'c', date: '2026-10-20', is_official: false, ranks: [], description: 'Teams Tournament. Ranking - 1. Team Sifat' };
const legacy = { id: 'd', date: '2025-09-01', ranks: [{ rank: 1, rating: 1, players: ['X'] }] };

test('sorts newest first without mutating', () => {
    const list = [teams, official, friendly];
    expect(sortByDateDesc(list).map(t => t.id)).toEqual(['a', 'b', 'c']);
    expect(list[0]).toBe(teams);
});

test('finds the latest official tournament with results; missing flag counts as official', () => {
    expect(latestOfficial([friendly, official])).toBe(official);
    expect(latestOfficial([legacy, friendly])).toBe(legacy);
    expect(latestOfficial([friendly])).toBeNull();
});

test('counts players and detects videos', () => {
    expect(turnout(official)).toBe(5);
    expect(turnout(friendly)).toBe(0);
    expect(hasVideos(friendly)).toBe(true);
    expect(hasVideos({ embed_url: '<iframe>' })).toBe(true);
    expect(hasVideos(official)).toBe(false);
});

test('titles and subtitles describe each kind of session', () => {
    expect(tournamentTitle(official)).toBe('Won by A R Fahim');
    expect(tournamentSubtitle(official)).toBe('Runner-up Hasan · 5 players');
    expect(tournamentTitle(friendly)).toBe('Friendly session');
    expect(tournamentTitle(teams)).toBe('Teams tournament');
    expect(tournamentSubtitle(friendly)).toBe('No ranking points');
    expect(tournamentTitle({ is_official: true, ranks: [] })).toBe('Official tournament');
    expect(tournamentSubtitle({ is_official: true, ranks: [{ rating: 1, players: ['A', 'B'] }] })).toBe('2 players');
});

test('podium lists the top three ratings and rating titles cover Cup and Plate', () => {
    expect(podium(official).map(r => r.rating)).toEqual([1, 2, 3]);
    expect(RATING_TITLES[1]).toBe('Cup Champion');
    expect(RATING_TITLES[8]).toBe('Plate Quarter-finalist');
});

test('tournament numbers count sessions in date order', () => {
    expect(tournamentNumber([friendly, official, teams], '2026-12-12')).toBe(3);
    expect(tournamentNumber([friendly, official, teams], '2026-10-20')).toBe(1);
});
