/** 'S. M. Imam Hasan' → 's-m-imam-hasan', for /players/:slug links. */
export const playerSlug = (name) => String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const findPlayerBySlug = (names, slug) => names.find(n => playerSlug(n) === slug) ?? null;

/** Two-letter avatar text. */
export const initials = (name) => {
    const words = String(name).replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
};
