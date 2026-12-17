import { useCallback, useEffect, useState } from 'react';
import { isAdminAuthenticated, refreshAdminSession, logoutAdmin } from '../utils/cookieUtils';

const announce = () => window.dispatchEvent(new Event('authStatusChanged'));

/**
 * Admin sign-in state shared by the app shell and admin-only controls.
 * Keeps the session fresh on mount and whenever the page becomes visible again.
 */
export const useAdminSession = () => {
    const [isAdmin, setIsAdmin] = useState(isAdminAuthenticated);

    useEffect(() => {
        const sync = () => setIsAdmin(isAdminAuthenticated());
        const refreshWhenVisible = () => {
            if (document.visibilityState === 'visible') refreshAdminSession();
        };
        refreshAdminSession();
        window.addEventListener('authStatusChanged', sync);
        document.addEventListener('visibilitychange', refreshWhenVisible);
        return () => {
            window.removeEventListener('authStatusChanged', sync);
            document.removeEventListener('visibilitychange', refreshWhenVisible);
        };
    }, []);

    const markSignedIn = useCallback(() => {
        setIsAdmin(true);
        announce();
    }, []);

    const signOut = useCallback(async () => {
        try {
            await logoutAdmin();
        } catch {
            return false;
        }
        setIsAdmin(false);
        announce();
        return true;
    }, []);

    return { isAdmin, markSignedIn, signOut };
};
