import fs from 'node:fs';
import path from 'node:path';
import { PALETTES, FONTS, THEME_PREFERENCES, resolveTheme, nextThemePreference } from './tokens';

const globalScss = fs.readFileSync(path.join(__dirname, '../styles/global.scss'), 'utf8');

const blockFor = (selector) => {
    const start = globalScss.indexOf(`${selector} {`);
    expect(start).toBeGreaterThanOrEqual(0);
    return globalScss.slice(start, globalScss.indexOf('}', start));
};

describe('design tokens', () => {
    test('light and dark palettes define the same tokens', () => {
        expect(Object.keys(PALETTES.dark).sort()).toEqual(Object.keys(PALETTES.light).sort());
    });

    test.each(['light', 'dark'])('global.scss declares every %s token with the same value', (mode) => {
        const block = blockFor(`[data-theme="${mode}"]`);
        Object.entries(PALETTES[mode]).forEach(([name, value]) => {
            const kebab = name.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`).replace(/(\d+)/, '-$1');
            expect(block).toContain(`--${kebab}: ${value};`);
        });
    });

    test('exposes the display and body font stacks', () => {
        expect(FONTS.display).toMatch(/^"Barlow Condensed"/);
        expect(FONTS.body).toMatch(/^"Inter"/);
    });
});

describe('resolveTheme', () => {
    test('uses an explicit preference as-is', () => {
        expect(resolveTheme('light', true)).toBe('light');
        expect(resolveTheme('dark', false)).toBe('dark');
    });

    test('follows the device setting for system or unknown preferences', () => {
        expect(resolveTheme('system', true)).toBe('dark');
        expect(resolveTheme('system', false)).toBe('light');
        expect(resolveTheme(undefined, true)).toBe('dark');
    });
});

test('nextThemePreference cycles system → light → dark → system', () => {
    expect(THEME_PREFERENCES).toEqual(['system', 'light', 'dark']);
    expect(nextThemePreference('system')).toBe('light');
    expect(nextThemePreference('light')).toBe('dark');
    expect(nextThemePreference('dark')).toBe('system');
    expect(nextThemePreference('unexpected')).toBe('light');
});
