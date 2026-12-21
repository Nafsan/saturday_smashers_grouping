import { parseISODate } from '../utils/dates';

const day = (value) => String(value || '').slice(0, 10);

/**
 * The server's payment search matches names partially ("Fahim" also finds "A R Fahim"),
 * so keep only the exact player, newest payment first.
 */
export const exactPayments = (items, name) => (items || [])
    .filter(p => p.player_name === name)
    .sort((a, b) => day(b.payment_date).localeCompare(day(a.payment_date)) || b.id - a.id);

/** ISO date (YYYY-MM-DD) of the newest payment, or null. */
export const lastPaidDate = (payments) => (payments.length ? day(payments[0].payment_date) : null);

/** "Today", "Yesterday", "9 days ago", "2 months ago", "1 year ago". */
export const sinceLabel = (iso, now = new Date()) => {
    if (!iso) return '';
    const then = parseISODate(day(iso));
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((today - then) / 86400000);
    if (days <= 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 30) return `${days} days ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;
    const years = Math.floor(days / 365);
    return `${years} year${years === 1 ? '' : 's'} ago`;
};

export const findBalance = (rows, name) => (rows || []).find(r => r.player_name === name) || null;
