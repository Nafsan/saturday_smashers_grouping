import { renderHook, act, waitFor } from '@testing-library/react';
import { useAdminSession } from './useAdminSession';
import { isAdminAuthenticated, refreshAdminSession, logoutAdmin } from '../utils/cookieUtils';

jest.mock('../utils/cookieUtils', () => ({
    isAdminAuthenticated: jest.fn(),
    refreshAdminSession: jest.fn().mockResolvedValue(false),
    logoutAdmin: jest.fn().mockResolvedValue(),
}));

beforeEach(() => {
    refreshAdminSession.mockResolvedValue(false);
    logoutAdmin.mockResolvedValue();
});

test('reads the session, refreshes it on mount and when the page becomes visible', () => {
    isAdminAuthenticated.mockReturnValue(true);
    const { result } = renderHook(() => useAdminSession());
    expect(result.current.isAdmin).toBe(true);
    expect(refreshAdminSession).toHaveBeenCalledTimes(1);
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(refreshAdminSession).toHaveBeenCalledTimes(2);
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    act(() => document.dispatchEvent(new Event('visibilitychange')));
    expect(refreshAdminSession).toHaveBeenCalledTimes(2);
});

test('follows sign-in changes announced by other parts of the app', () => {
    isAdminAuthenticated.mockReturnValue(false);
    const { result } = renderHook(() => useAdminSession());
    expect(result.current.isAdmin).toBe(false);
    isAdminAuthenticated.mockReturnValue(true);
    act(() => window.dispatchEvent(new Event('authStatusChanged')));
    expect(result.current.isAdmin).toBe(true);
});

test('markSignedIn and signOut update the session and notify listeners', async () => {
    isAdminAuthenticated.mockReturnValue(false);
    const heard = jest.fn();
    window.addEventListener('authStatusChanged', heard);
    const { result } = renderHook(() => useAdminSession());
    isAdminAuthenticated.mockReturnValue(true); // the login dialog has set the session cookie
    act(() => result.current.markSignedIn());
    expect(result.current.isAdmin).toBe(true);
    expect(heard).toHaveBeenCalledTimes(1);
    logoutAdmin.mockImplementation(async () => { isAdminAuthenticated.mockReturnValue(false); });
    let ok;
    await act(async () => { ok = await result.current.signOut(); });
    expect(ok).toBe(true);
    expect(logoutAdmin).toHaveBeenCalled();
    expect(result.current.isAdmin).toBe(false);
    window.removeEventListener('authStatusChanged', heard);
});

test('signOut reports failure and keeps the admin signed in when the server refuses', async () => {
    isAdminAuthenticated.mockReturnValue(true);
    logoutAdmin.mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useAdminSession());
    let ok;
    await act(async () => { ok = await result.current.signOut(); });
    expect(ok).toBe(false);
    await waitFor(() => expect(result.current.isAdmin).toBe(true));
});
