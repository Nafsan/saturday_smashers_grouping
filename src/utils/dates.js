const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Reads 'YYYY-MM-DD' (optionally with a time) as a local calendar date, so no timezone shift. */
export const parseISODate = (iso) => {
    if (!iso) return null;
    const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
};

export const toISODate = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const withDate = (iso, fn) => { const d = parseISODate(iso); return d ? fn(d) : ''; };

/** 'Sat 12 Dec' */
export const formatShortDay = (iso) => withDate(iso, d => `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`);
/** '12 Dec 2026' */
export const formatLongDate = (iso) => withDate(iso, d => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`);
/** 'DEC' */
export const monthShort = (iso) => withDate(iso, d => MONTHS[d.getMonth()].slice(0, 3).toUpperCase());
/** '05' */
export const dayOfMonth = (iso) => withDate(iso, d => String(d.getDate()).padStart(2, '0'));
/** 'October 2026' */
export const monthYear = (iso) => withDate(iso, d => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`);
/** Parts for a large date display. */
export const formatFullDay = (iso) => {
    const d = parseISODate(iso);
    return d ? { weekday: DAYS[d.getDay()], day: d.getDate(), month: MONTHS[d.getMonth()], year: d.getFullYear() } : null;
};
