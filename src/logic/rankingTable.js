import { calculateRankings } from './ranking';

const nameOf = (p) => (typeof p === 'string' ? p : p.name);

const tieReason = (p, other, above) => {
    if (above) {
        if (p.weightedAverage < other.weightedAverage) return `having a lower Weighted Average (${p.weightedAverage.toFixed(2)} vs ${other.weightedAverage.toFixed(2)})`;
        if (p.bestRating < other.bestRating) return `better Best Performance (#${p.bestRating} vs #${other.bestRating})`;
        if (p.playedCount > other.playedCount) return `higher Attendance (${p.playedCount} vs ${other.playedCount} games)`;
        return 'alphabetical order';
    }
    if (p.weightedAverage > other.weightedAverage) return `having a higher Weighted Average (${p.weightedAverage.toFixed(2)} vs ${other.weightedAverage.toFixed(2)})`;
    if (p.bestRating > other.bestRating) return `lower Best Performance (#${p.bestRating} vs #${other.bestRating})`;
    if (p.playedCount < other.playedCount) return `lower Attendance (${p.playedCount} vs ${other.playedCount} games)`;
    return 'alphabetical order';
};

/** Adds rank, tie flag and a plain-language tie explanation to an ordered list. */
const withTies = (list) => list.map((p, i) => {
    const next = list[i + 1], prev = list[i - 1];
    const parts = [];
    if (next && next.average === p.average) parts.push(`Ranked above ${next.name} due to ${tieReason(p, next, true)}`);
    if (prev && prev.average === p.average) parts.push(`Ranked below ${prev.name} due to ${tieReason(p, prev, false)}`);
    return { ...p, rank: i + 1, isTied: parts.length > 0, tieInfo: parts.join('. ') };
});

/**
 * The rankings page table: players with 2+ official results are ranked; those
 * with one are New; those with none are Inactive; guests are listed separately.
 */
export const buildRankingTable = (history, players, rank = calculateRankings) => {
    const guests = new Set(players.filter(p => typeof p === 'object' && p?.is_guest).map(p => p.name));
    const all = rank(history, players.map(nameOf));
    const members = all.filter(p => !guests.has(p.name));
    return {
        ranked: withTies(members.filter(p => p.playedCount >= 2)),
        newPlayers: members.filter(p => p.playedCount === 1),
        inactive: members.filter(p => p.playedCount === 0),
        guests: all.filter(p => guests.has(p.name)),
    };
};

/** Every placing a player has, newest first. */
export const playerBreakdown = (history, name) => [...history]
    .sort((a, b) => b.date.localeCompare(a.date))
    .flatMap(t => t.ranks.filter(r => r.players.includes(name)).map(r => ({ date: t.date, rank: r.rank, rating: r.rating })));

/**
 * Places gained (+) or lost (−) since the table before the latest official
 * tournament; 'new' when the player was not ranked before.
 */
export const rankMovement = (history, players) => {
    const official = [...history].filter(t => t.is_official !== false && t.ranks.length).sort((a, b) => b.date.localeCompare(a.date));
    const moves = new Map();
    if (!official.length) return moves;
    const before = buildRankingTable(history.filter(t => t !== official[0]), players).ranked;
    const prev = new Map(before.map(p => [p.name, p.rank]));
    buildRankingTable(history, players).ranked.forEach(p => {
        moves.set(p.name, prev.has(p.name) ? prev.get(p.name) - p.rank : 'new');
    });
    return moves;
};
