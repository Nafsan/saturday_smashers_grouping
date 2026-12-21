import { routerBasename, legacyHashPath, upgradeLegacyHashUrl } from './routerBase';

test('the router basename is the deploy base without its trailing slash', () => {
    expect(routerBasename('/')).toBe('/');
    expect(routerBasename('')).toBe('/');
    expect(routerBasename(undefined)).toBe('/');
    expect(routerBasename('/saturday_smashers_grouping/')).toBe('/saturday_smashers_grouping');
});

test('old #/ links map to the same page at a clean path, keeping their query', () => {
    expect(legacyHashPath({ hash: '#/rankings', search: '' }, '/')).toBe('/rankings');
    expect(legacyHashPath({ hash: '#/players/dipro?tab=videos', search: '' }, '/')).toBe('/players/dipro?tab=videos');
    expect(legacyHashPath({ hash: '#/history?t=abc', search: '' }, '/saturday_smashers_grouping/')).toBe('/saturday_smashers_grouping/history?t=abc');
    expect(legacyHashPath({ hash: '#/', search: '?auth=success' }, '/')).toBe('/?auth=success');
});

test('addresses without an old-style hash are left alone', () => {
    expect(legacyHashPath({ hash: '', search: '' }, '/')).toBeNull();
    expect(legacyHashPath({ hash: '#section', search: '' }, '/')).toBeNull();
});

test('upgrading rewrites the address in place without adding a history entry', () => {
    const win = { location: { hash: '#/fund', search: '' }, history: { replaceState: jest.fn() } };
    expect(upgradeLegacyHashUrl(win, '/')).toBe(true);
    expect(win.history.replaceState).toHaveBeenCalledWith(null, '', '/fund');
    const clean = { location: { hash: '', search: '' }, history: { replaceState: jest.fn() } };
    expect(upgradeLegacyHashUrl(clean, '/')).toBe(false);
    expect(clean.history.replaceState).not.toHaveBeenCalled();
});
