/* Player profile statistics. Category rules and messages come from the former Player Statistics modal. */
export const PLAYER_CATEGORIES = {
    categories: [
        { id: "consistent_champion", name: "Consistent Champion", statements: ["🏆 You're a true champion! Your consistency at the top is remarkable. Keep dominating!", "👑 Excellence is your standard! Your regular podium finishes inspire everyone.", "⭐ A champion's mindset shows in every tournament. Your dedication is unmatched!", "🔥 Top-tier performance is your norm. You set the bar for everyone else!"] },
        { id: "comeback_king", name: "Comeback King", statements: ["💪 Your resilience is inspiring! You never stay down for long.", "🚀 Every setback is just a setup for your comeback. Keep bouncing back!", "⚡ You prove that champions aren't defined by falls, but by how they rise!", "🎯 Your ability to recover and improve is what makes you special!"] },
        { id: "plate_specialist", name: "Plate Specialist", statements: ["🛡️ You own the Plate division! Your dominance here is undeniable.", "💎 Plate champion through and through! Your consistency is your strength.", "🌟 You've made the Plate your kingdom. Keep ruling!", "⚔️ Every Plate tournament is your battlefield, and you're winning the war!"] },
        { id: "rising_star", name: "Rising Star", statements: ["📈 Your improvement trajectory is incredible! The sky's the limit!", "🌠 Rising fast! Your recent performances show you're destined for greatness.", "🚀 Watch out world! This rising star is about to shine bright!", "✨ Your growth is exponential. Keep climbing, champion!", "🔝 The only way is up! Your progress is phenomenal!"] },
        { id: "versatile_performer", name: "Versatile Performer", statements: ["🎭 Versatility is your superpower! You excel everywhere you play.", "🌈 Cup or Plate, you bring your A-game. True all-rounder!", "⚖️ Balanced and brilliant! Your adaptability sets you apart.", "🎪 You're comfortable in any arena. That's the mark of a true competitor!"] },
        { id: "cup_regular", name: "Cup Regular", statements: ["🏅 Cup is your home! You belong among the elite.", "👊 You're a Cup mainstay! Your presence in top tier is well-earned.", "💫 Cup regular with championship potential! Keep pushing!", "🎖️ You've earned your place in the Cup. Now claim your trophy!"] },
        { id: "underdog_hero", name: "Underdog Hero", statements: ["🦸 When you peak, you're unstoppable! Those breakthrough moments are magic!", "💥 Your surprise victories keep everyone on their toes!", "🎲 Unpredictability is your weapon. When you strike, you strike hard!", "⚡ Those clutch performances show your true potential. Unleash it more often!", "🌟 Your best is championship-level. Bring it out consistently!"] },
        { id: "steady_eddie", name: "Steady Eddie", statements: ["🎯 Consistency is key, and you've mastered it! Solid as a rock.", "⚓ Reliable and steady! Your consistency is your foundation for growth.", "📊 Your stable performance shows discipline. Now reach for the stars!", "🔄 Steady progress beats wild swings. You're building something great!"] },
        { id: "wildcard", name: "Wildcard", statements: ["🎰 You're the wildcard! When you're hot, you're unstoppable!", "🌪️ Unpredictable and exciting! Find your rhythm and you'll dominate.", "🎢 Your performance is a rollercoaster, but those highs are incredible!", "⚡ Channel that peak performance more often and you'll be unstoppable!", "🔮 Your potential is sky-high. Consistency will unlock it!"] },
        { id: "plate_warrior", name: "Plate Warrior", statements: ["⚔️ Plate Warrior! Your dominance in this division is legendary!", "🛡️ You've conquered the Plate! Multiple championships prove your class.", "👑 Plate royalty! Your reign continues with every tournament.", "💪 Plate champion multiple times over! You're the one to beat!", "🏆 The Plate belongs to you! Your legacy is being written!"] },
        { id: "cup_contender", name: "Cup Contender", statements: ["🥇 You're always in the mix! Cup contender through and through.", "🎯 Top 4 is your territory! That championship is within reach.", "💎 Elite performer! You belong among the best.", "🔥 You're knocking on the door of greatness! Keep pushing!", "⭐ Semi-finals and beyond is your standard. Championship next!"] },
        { id: "developing_talent", name: "Developing Talent", statements: ["🌱 Welcome to the journey! Every tournament is a learning experience.", "🎓 You're building your legacy one tournament at a time!", "🚀 New to the scene but full of potential! The future is bright!", "💫 Every champion started somewhere. Your journey has begun!", "🌟 Fresh talent with unlimited potential! Keep learning and growing!"] },
        { id: "tournament_veteran", name: "Tournament Veteran", statements: ["🎖️ Veteran presence! Your experience is invaluable to the community.", "👴 You've seen it all! Your dedication to the game is inspiring.", "📚 Tournament wisdom personified! Your consistency in showing up matters.", "🏛️ A pillar of the community! Your commitment is legendary.", "⏰ Time and dedication build champions. You embody both!"] },
        { id: "clutch_performer", name: "Clutch Performer", statements: ["🔥 You're heating up! Recent form is outstanding!", "📈 Peaking at the right time! Your best is yet to come!", "⚡ On fire lately! This momentum is championship-worthy!", "💪 Your recent surge shows you're ready for the next level!", "🎯 Locked in! Your current form is exceptional!"] },
        { id: "balanced_competitor", name: "Balanced Competitor", statements: ["⚖️ Balanced and competitive! You bring solid performance every time.", "🎯 Consistent competitor! Your presence makes every tournament better.", "💪 You show up and compete! That's what champions are made of.", "🌟 Every tournament is an opportunity to shine. Keep competing!", "🏓 Your competitive spirit is what it's all about! Keep playing!"] }
    ]
};

const STAT_KEYS = [null, 'cupChampion', 'cupRunnerUp', 'cupSemiFinalist', 'cupQuarterFinalist', 'plateChampion', 'plateRunnerUp', 'plateSemiFinalist', 'plateQuarterFinalist'];

/** A player's official placings, newest first, in the shape the profile charts use. */
export const computeStatistics = (history, name) => {
    const stats = { cupChampion: 0, cupRunnerUp: 0, cupSemiFinalist: 0, cupQuarterFinalist: 0, plateChampion: 0, plateRunnerUp: 0, plateSemiFinalist: 0, plateQuarterFinalist: 0, totalTournaments: 0, ranks: [] };
    [...history].sort((a, b) => b.date.localeCompare(a.date)).forEach(t => {
        const group = (t.ranks || []).find(r => r.players.includes(name));
        if (!group) return;
        stats.totalTournaments += 1;
        stats.ranks.push({ date: t.date, rank: group.rank, rating: group.rating });
        if (STAT_KEYS[group.rating]) stats[STAT_KEYS[group.rating]] += 1;
    });
    return stats;
};

const find = (id) => PLAYER_CATEGORIES.categories.find(c => c.id === id);

/** The player type shown on the profile (rules unchanged from the Player Statistics modal). */
export const playerCategory = (statistics, pick = Math.random) => {
    if (!statistics || statistics.totalTournaments === 0) return null;
    const s = statistics;
    const totalCup = s.cupChampion + s.cupRunnerUp + s.cupSemiFinalist + s.cupQuarterFinalist;
    const totalPlate = s.plateChampion + s.plateRunnerUp + s.plateSemiFinalist + s.plateQuarterFinalist;
    const cupPercentage = (totalCup / s.totalTournaments) * 100;
    const topTwoPercentage = ((s.cupChampion + s.cupRunnerUp) / s.totalTournaments) * 100;
    const topFourPercentage = ((s.cupChampion + s.cupRunnerUp + s.cupSemiFinalist) / s.totalTournaments) * 100;
    const platePercentage = (totalPlate / s.totalTournaments) * 100;
    const recent = s.ranks.slice(0, 5).map(r => r.rating);
    const older = s.ranks.slice(5, 10).map(r => r.rating);
    const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
    const recentAvg = avg(recent), olderAvg = avg(older);
    const isImproving = recentAvg < olderAvg && recent.length >= 3;
    const avgRating = avg(s.ranks.map(r => r.rating));
    const stdDev = Math.sqrt(avg(s.ranks.map(r => (r.rating - avgRating) ** 2)));

    let id;
    if (s.totalTournaments < 5) id = 'developing_talent';
    else if (s.totalTournaments >= 15) id = 'tournament_veteran';
    else if (topTwoPercentage >= 60) id = 'consistent_champion';
    else if (isImproving && recentAvg <= 3) id = 'rising_star';
    else if (recentAvg < olderAvg - 1 && s.totalTournaments >= 8) id = 'comeback_king';
    else if (platePercentage >= 70) id = s.plateChampion >= 3 ? 'plate_warrior' : 'plate_specialist';
    else if (cupPercentage >= 70) id = topFourPercentage >= 50 ? 'cup_contender' : 'cup_regular';
    else if (platePercentage >= 40 && cupPercentage >= 40) id = 'versatile_performer';
    else if (stdDev >= 2) id = s.cupChampion >= 1 || s.cupRunnerUp >= 1 ? 'underdog_hero' : 'wildcard';
    else if (avgRating >= 3 && avgRating <= 6 && stdDev < 1.5) id = 'steady_eddie';
    else if (recentAvg < avgRating && s.totalTournaments >= 5) id = 'clutch_performer';
    else id = 'balanced_competitor';

    const category = find(id);
    return { ...category, selectedStatement: category.statements[Math.floor(pick() * category.statements.length)] };
};

export const ACHIEVEMENTS = [
    { key: 'cupChampion', name: 'Cup Champion', color: 'var(--gold)' },
    { key: 'cupRunnerUp', name: 'Cup Runner-up', color: 'var(--silver)' },
    { key: 'cupSemiFinalist', name: 'Cup Semi-finalist', color: 'var(--bronze)' },
    { key: 'cupQuarterFinalist', name: 'Cup Quarter-finalist', color: 'var(--muted)' },
    { key: 'plateChampion', name: 'Plate Champion', color: 'var(--chart-d)' },
    { key: 'plateRunnerUp', name: 'Plate Runner-up', color: 'color-mix(in srgb, var(--chart-d) 75%, var(--surface))' },
    { key: 'plateSemiFinalist', name: 'Plate Semi-finalist', color: 'color-mix(in srgb, var(--chart-d) 55%, var(--surface))' },
    { key: 'plateQuarterFinalist', name: 'Plate Quarter-finalist', color: 'color-mix(in srgb, var(--chart-d) 35%, var(--surface))' },
];

export const cupPlateSplit = (s) => {
    const cup = s.cupChampion + s.cupRunnerUp + s.cupSemiFinalist + s.cupQuarterFinalist;
    return { cup, plate: s.totalTournaments - cup };
};

const limitFor = (range, total) => (range === 'all' ? total : Number(range));

/** Rating per tournament, oldest to newest, for the last 10, 20 or all tournaments. */
export const trendData = (s, range) => s.ranks.slice(0, limitFor(range, s.ranks.length)).reverse().map(r => ({ date: r.date, rating: r.rating }));

/** Rank per player per tournament (oldest to newest), as on the old home page's trend chart. */
export const compareData = (history, range) => {
    const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
    return sorted.slice(-limitFor(range, sorted.length)).map(t => {
        const point = { date: t.date };
        (t.ranks || []).forEach(r => r.players.forEach(p => { point[p] = r.rank; }));
        return point;
    });
};

const HOURS = { second: 1 / 3600, minute: 1 / 60, hour: 1, day: 24, week: 168, month: 720, year: 8760 };
/** '3 weeks ago' → hours, for newest-first sorting; unknown ages sort last. */
export const videoAgeHours = (text) => {
    if (!text) return Infinity;
    const [value, unit = ''] = text.toLowerCase().split(' ');
    const key = Object.keys(HOURS).find(k => unit.includes(k));
    return key ? parseInt(value, 10) * HOURS[key] : Infinity;
};
export const sortVideosByAge = (videos) => [...videos].sort((a, b) => videoAgeHours(a.publishedTime) - videoAgeHours(b.publishedTime));
