import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toggleTheme } from '../store/appSlice';
import { nextThemePreference } from '../theme/tokens';
import { Sun, Moon, Monitor } from 'lucide-react';
import './ThemeToggle.scss';

const ICONS = { system: Monitor, light: Sun, dark: Moon };

/** Cycles the theme preference: follow the device, then light, then dark. */
const ThemeToggle = () => {
    const dispatch = useDispatch();
    const theme = useSelector(state => state.app.theme);
    const next = nextThemePreference(theme);
    const label = `Theme: ${theme}. Switch to ${next} theme`;
    const Icon = ICONS[theme] || Monitor;

    return (
        <button type="button" className="theme-toggle" onClick={() => dispatch(toggleTheme())} aria-label={label} title={label}>
            <Icon className="theme-icon" size={18} />
        </button>
    );
};

export default ThemeToggle;
