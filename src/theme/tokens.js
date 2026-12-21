/**
 * Design tokens for the Saturday Smashers UI.
 *
 * These values are the single source for colours used from JavaScript (the MUI
 * theme, charts). `src/styles/global.scss` declares the same values as CSS custom
 * properties; `tokens.test.js` fails if the two drift apart.
 */

export const PALETTES = {
    light: {
        bg: '#F3F5F9',
        surface: '#FFFFFF',
        surface2: '#EBEFF5',
        line: '#DCE2EB',
        fg: '#0D1625',
        muted: '#5A6679',
        accent: '#1D4ED8',
        accentSoft: '#E3EAFD',
        onAccent: '#FFFFFF',
        hero: '#1D4ED8',
        ball: '#EA6A12',
        ballSoft: '#FDEBDD',
        pos: '#12804A',
        posSoft: '#DDF3E7',
        neg: '#CC3434',
        negSoft: '#FBE3E3',
        gold: '#B8860B',
        silver: '#7D8899',
        bronze: '#A65A22',
        chartA: '#1D4ED8',
        chartB: '#EA6A12',
        chartC: '#7C3AED',
        chartD: '#0E9384',
    },
    dark: {
        bg: '#080D17',
        surface: '#111A2A',
        surface2: '#18233A',
        line: '#233049',
        fg: '#E7ECF4',
        muted: '#8E9AB0',
        accent: '#6E98FF',
        accentSoft: '#1A2B55',
        onAccent: '#07101F',
        hero: '#2347B8',
        ball: '#FF8B3D',
        ballSoft: '#3A2414',
        pos: '#3FD68D',
        posSoft: '#12301F',
        neg: '#FF7070',
        negSoft: '#3A1818',
        gold: '#F0C04A',
        silver: '#B9C3D1',
        bronze: '#DD8C4F',
        chartA: '#6E98FF',
        chartB: '#FF8B3D',
        chartC: '#B794FF',
        chartD: '#3CCFBE',
    },
};

export const FONTS = {
    display: '"Barlow Condensed", "Arial Narrow", "Roboto Condensed", sans-serif',
    body: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
};

/** Theme choices a member can make. `system` follows the device setting. */
export const THEME_PREFERENCES = ['system', 'light', 'dark'];

/** Returns the palette to paint: an explicit choice wins, otherwise the device decides. */
export const resolveTheme = (preference, prefersDark) => {
    if (preference === 'light' || preference === 'dark') return preference;
    return prefersDark ? 'dark' : 'light';
};

/** The theme button cycles system → light → dark → system. */
export const nextThemePreference = (preference) => {
    const index = THEME_PREFERENCES.indexOf(preference);
    if (index < 0) return 'light';
    return THEME_PREFERENCES[(index + 1) % THEME_PREFERENCES.length];
};
