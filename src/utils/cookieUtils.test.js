import { setThemeCookie, getThemeCookie, isAdminAuthenticated } from './cookieUtils';

test('persists theme independently from authentication and ignores unrelated cookies', () => {
    document.cookie = 'unrelated=value;path=/';
    expect(getThemeCookie()).toBeNull();
    setThemeCookie('light');
    expect(getThemeCookie()).toBe('light');
    setThemeCookie('dark');
    expect(getThemeCookie()).toBe('dark');
});

test('loads authentication from the server session instead of a password cookie', async () => {
    const { refreshAdminSession, isAdminAuthenticated } = require('./cookieUtils');
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ authenticated: true }) });
    await refreshAdminSession();
    expect(isAdminAuthenticated()).toBe(true);
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/auth/session'), expect.any(Object));
});

test('logout revokes the server session', async () => {
    const { logoutAdmin } = require('./cookieUtils');
    global.fetch = jest.fn().mockResolvedValue({ ok: true });
    await logoutAdmin();
    expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/auth/logout'), expect.objectContaining({ method: 'POST' }));
});

test('a legacy password cookie does not grant admin status', async () => {
    const { refreshAdminSession, isAdminAuthenticated } = require('./cookieUtils');
    document.cookie = 'ss_admin_auth=test-admin-only;path=/';
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 });
    await refreshAdminSession();
    expect(isAdminAuthenticated()).toBe(false);
});

test('does not expose legacy password-cookie helpers', () => {
    const utilities = require('./cookieUtils');
    expect(utilities).not.toHaveProperty('getAdminAuthCookie');
    expect(utilities).not.toHaveProperty('setAdminAuthCookie');
});


describe('transient session-check failures', () => {
    const signIn = async (refreshAdminSession) => {
        global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ authenticated: true }) });
        await refreshAdminSession();
    };

    test('a 401 response signs the admin out', async () => {
        const { refreshAdminSession, isAdminAuthenticated } = require('./cookieUtils');
        await signIn(refreshAdminSession);
        global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 });
        await expect(refreshAdminSession()).resolves.toBe(false);
        expect(isAdminAuthenticated()).toBe(false);
    });

    test.each([502, 503, 504, 500])('a %i response keeps the current sign-in state', async (status) => {
        const { refreshAdminSession, isAdminAuthenticated } = require('./cookieUtils');
        await signIn(refreshAdminSession);
        global.fetch = jest.fn().mockResolvedValue({ ok: false, status });
        await expect(refreshAdminSession()).resolves.toBe(true);
        expect(isAdminAuthenticated()).toBe(true);
    });

    test('a network error keeps the current sign-in state', async () => {
        const { refreshAdminSession, isAdminAuthenticated } = require('./cookieUtils');
        await signIn(refreshAdminSession);
        global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));
        await expect(refreshAdminSession()).resolves.toBe(true);
        expect(isAdminAuthenticated()).toBe(true);
    });

    test('an unreadable success body keeps the current sign-in state', async () => {
        const { refreshAdminSession, isAdminAuthenticated } = require('./cookieUtils');
        await signIn(refreshAdminSession);
        global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad json'); } });
        await expect(refreshAdminSession()).resolves.toBe(true);
        expect(isAdminAuthenticated()).toBe(true);
    });

    test('still notifies listeners after a transient failure', async () => {
        const { refreshAdminSession } = require('./cookieUtils');
        const listener = jest.fn();
        window.addEventListener('authStatusChanged', listener);
        global.fetch = jest.fn().mockRejectedValue(new TypeError('Failed to fetch'));
        await refreshAdminSession();
        window.removeEventListener('authStatusChanged', listener);
        expect(listener).toHaveBeenCalled();
    });
});
