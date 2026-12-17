/** Fund balance helpers. Balances come from GET /fund/balances. */

const EPSILON = 0.005; // under half a paisa counts as settled

export const balanceStatus = (amount) => {
    if (amount < -EPSILON) return 'negative';
    if (amount > EPSILON) return 'positive';
    return 'settled';
};

const members = (list) => list.filter(b => !b.is_guest);

export const balanceCounts = (list) => {
    const m = members(list);
    return {
        all: m.length,
        positive: m.filter(b => balanceStatus(b.current_balance) === 'positive').length,
        negative: m.filter(b => balanceStatus(b.current_balance) === 'negative').length,
        settled: m.filter(b => balanceStatus(b.current_balance) === 'settled').length,
        guests: list.length - m.length,
    };
};

/** filter: 'all' | 'positive' | 'negative' (members) or 'guests'. */
export const filterBalances = (list, filter, query) => {
    const q = query.trim().toLowerCase();
    const pool = filter === 'guests' ? list.filter(b => b.is_guest) : members(list);
    return pool.filter(b => (filter === 'all' || filter === 'guests' || balanceStatus(b.current_balance) === filter)
        && b.player_name.toLowerCase().includes(q));
};

const ORDER = { negative: 0, positive: 1, settled: 2 };
const SORTS = {
    name: (a, b) => a.player_name.localeCompare(b.player_name),
    low: (a, b) => a.current_balance - b.current_balance,
    high: (a, b) => b.current_balance - a.current_balance,
    days: (a, b) => b.days_played - a.days_played,
    // Negative first (largest debt at the top), then positive and settled by name.
    grouped: (a, b) => {
        const sa = balanceStatus(a.current_balance), sb = balanceStatus(b.current_balance);
        if (sa !== sb) return ORDER[sa] - ORDER[sb];
        return sa === 'negative' ? a.current_balance - b.current_balance : a.player_name.localeCompare(b.player_name);
    },
};

export const sortBalances = (list, mode) => [...list].sort(SORTS[mode] || SORTS.grouped);

/** Consecutive runs of the same status, for section headings. */
export const groupBalances = (sorted) => sorted.reduce((groups, row) => {
    const status = balanceStatus(row.current_balance);
    const last = groups[groups.length - 1];
    if (last && last.status === status) last.rows.push(row);
    else groups.push({ status, rows: [row] });
    return groups;
}, []);

export const formatMoney = (amount, { signed = true } = {}) => {
    const text = `৳${Math.abs(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    if (!signed) return text;
    const status = balanceStatus(amount);
    if (status === 'positive') return `+${text}`;
    if (status === 'negative') return `−${text}`;
    return text;
};

export const balancesAsText = (rows, title) =>
    [`Saturday Smashers Fund · ${title}`, ...rows.map(b => `${b.player_name}: ${formatMoney(b.current_balance)}`)].join('\n');
