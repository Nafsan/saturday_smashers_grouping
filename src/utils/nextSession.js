import { parseISODate, toISODate } from './dates';

const DAY = 24 * 60 * 60 * 1000;

/**
 * The next club session: the stored date while it is today or later, otherwise the
 * coming Saturday (a week ahead when today is Saturday), as the home page always did.
 */
export const nextSession = (storedIso, now = new Date()) => {
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const stored = parseISODate(storedIso);
    let date = stored && stored >= today ? stored : null;
    if (!date) {
        date = new Date(today);
        date.setDate(today.getDate() + ((6 - today.getDay() + 7) % 7 || 7));
    }
    return { iso: toISODate(date), daysAway: Math.round((date - today) / DAY) };
};

export const countdownLabel = (daysAway) => {
    if (daysAway === 0) return 'Today';
    if (daysAway === 1) return 'Tomorrow';
    return `In ${daysAway} days`;
};
