/** Placing titles by rating (1–4 Cup, 5–8 Plate), as on the result poster. */
export const RATING_TITLES = {
    1: 'Cup Champion',
    2: 'Cup Runner-up',
    3: 'Cup Semi-finalist',
    4: 'Cup Quarter-finalist',
    5: 'Plate Champion',
    6: 'Plate Runner-up',
    7: 'Plate Semi-finalist',
    8: 'Plate Quarter-finalist',
};

export const isOfficial = (t) => t.is_official !== false;

export const sortByDateDesc = (list) => [...list].sort((a, b) => b.date.localeCompare(a.date));

export const latestOfficial = (history) => sortByDateDesc(history).find(t => isOfficial(t) && t.ranks?.length) ?? null;

export const turnout = (t) => (t.ranks || []).reduce((n, r) => n + r.players.length, 0);

export const hasVideos = (t) => Boolean(t.playlist_url || t.embed_url);

const byRating = (t, rating) => (t.ranks || []).find(r => r.rating === rating);

export const tournamentTitle = (t) => {
    if (!isOfficial(t)) return /team/i.test(t.description || '') ? 'Teams tournament' : 'Friendly session';
    const winner = byRating(t, 1);
    return winner ? `Won by ${winner.players.join(' & ')}` : 'Official tournament';
};

export const tournamentSubtitle = (t) => {
    if (!isOfficial(t)) return 'No ranking points';
    const runnerUp = byRating(t, 2);
    const count = `${turnout(t)} players`;
    return runnerUp ? `Runner-up ${runnerUp.players.join(' & ')} · ${count}` : count;
};

export const podium = (t) => (t.ranks || []).filter(r => r.rating <= 3).sort((a, b) => a.rating - b.rating);

/** 1-based position of a session in date order. */
export const tournamentNumber = (history, date) =>
    [...history].sort((a, b) => a.date.localeCompare(b.date)).findIndex(t => t.date === date) + 1;
