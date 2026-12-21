import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const MAX_RESTORE_FRAMES = 30;

/**
 * Page-level scrolling for the app shell:
 * - opening another page starts at the top;
 * - Back (browser or in-app) returns to where the member was on that page;
 * - changes that keep the page (tabs, filters in the query string) leave the scroll alone.
 * Pages that want a specific spot (History's linked tournament) scroll there in their own effect,
 * which runs after this layout effect.
 */
export const useScrollRestoration = () => {
    const { pathname, key } = useLocation();
    const navigationType = useNavigationType();
    const positions = useRef(new Map());
    const lastY = useRef(0);
    const previous = useRef({ key, pathname });

    useEffect(() => {
        const { history } = window;
        const before = history.scrollRestoration;
        history.scrollRestoration = 'manual';
        const onScroll = () => { lastY.current = window.scrollY; };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            history.scrollRestoration = before;
        };
    }, []);

    useLayoutEffect(() => {
        const prev = previous.current;
        if (prev.key === key) return undefined;
        positions.current.set(prev.key, lastY.current);
        previous.current = { key, pathname };
        if (prev.pathname === pathname) return undefined;

        const target = navigationType === 'POP' ? positions.current.get(key) ?? 0 : 0;
        window.scrollTo(0, target);
        lastY.current = target;
        if (!target) return undefined;

        // The page may still be growing (data, images); keep trying briefly until the spot exists.
        let frames = 0;
        let frame;
        const retry = () => {
            if (Math.abs(window.scrollY - target) < 2 || ++frames > MAX_RESTORE_FRAMES) return;
            window.scrollTo(0, target);
            frame = window.requestAnimationFrame(retry);
        };
        frame = window.requestAnimationFrame(retry);
        return () => window.cancelAnimationFrame?.(frame);
    }, [key, pathname, navigationType]);
};
