import { useEffect, useState } from 'react';
import { resolveTheme } from './tokens';

const QUERY = '(prefers-color-scheme: dark)';
const deviceIsDark = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches;

/** Turns the stored preference ('system' | 'light' | 'dark') into the palette to paint, tracking device changes. */
export const useResolvedTheme = (preference) => {
    const [prefersDark, setPrefersDark] = useState(deviceIsDark);

    useEffect(() => {
        if (typeof window.matchMedia !== 'function') return undefined;
        const mql = window.matchMedia(QUERY);
        const onChange = (event) => setPrefersDark(event.matches);
        setPrefersDark(mql.matches);
        mql.addEventListener('change', onChange);
        return () => mql.removeEventListener('change', onChange);
    }, []);

    return resolveTheme(preference, prefersDark);
};
