/** React Router basename for the deploy base ('/' on Vercel, '/<repo>/' on GitHub Pages). */
export const routerBasename = (base) => {
    const trimmed = (base || '/').replace(/\/+$/, '');
    return trimmed || '/';
};

/**
 * The clean address for an old hash-style link (`/#/players/dipro?tab=videos`),
 * or null when the address has no `#/` route in it.
 */
export const legacyHashPath = (location, base) => {
    const { hash = '', search = '' } = location;
    if (!hash.startsWith('#/')) return null;
    const prefix = routerBasename(base).replace(/\/$/, '');
    const route = hash.slice(1);
    // A query before the hash (e.g. Google sign-in's ?auth=success) is kept when the route has none.
    return prefix + route + (route.includes('?') ? '' : search);
};

/** Rewrites an old `#/` address in place so shared links and bookmarks keep working. */
export const upgradeLegacyHashUrl = (win = window, base = import.meta.env.BASE_URL) => {
    const next = legacyHashPath(win.location, base);
    if (next === null) return false;
    win.history.replaceState(null, '', next);
    return true;
};
