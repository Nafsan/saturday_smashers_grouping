import React, { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, MenuItem, ListItemIcon } from '@mui/material';
import {
    Home, Trophy, Users, Wallet, MoreHorizontal, Flag, History, ChevronLeft,
    ShieldCheck, LogIn, LogOut, UserPlus, ClipboardCheck,
} from 'lucide-react';
import ThemeToggle from '../ThemeToggle';
import ErrorBoundary from '../ErrorBoundary';
import { useScrollRestoration } from '../../hooks/useScrollRestoration';
import { useAdminActions } from '../../context/AdminActionsContext';
import './AppShell.scss';

const TABS = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/rankings', label: 'Rankings', icon: Trophy },
    { to: '/players', label: 'Players', icon: Users },
    { to: '/fund', label: 'Fund', icon: Wallet },
];
const EXTRA = [
    { to: '/national-ranking', label: 'National ranking', short: 'National', icon: Flag },
    { to: '/history', label: 'History', icon: History },
];
const MORE_SECTION = ['/more', '/national-ranking', '/history'];

/** Where the back link goes from a sub-page; top-level pages have none. */
export const backTarget = (pathname) => {
    if (pathname.startsWith('/players/')) return '/players';
    if (pathname === '/fund/admin') return '/fund';
    if (pathname === '/national-ranking') return '/more';
    if (pathname === '/history' || pathname === '/fixture') return '/';
    return null;
};

const AppShell = () => {
    const { pathname, key } = useLocation();
    const navigate = useNavigate();
    useScrollRestoration();
    const { isAdmin, signOut, openSignIn, openAddPlayer, openResults } = useAdminActions();
    const [menuAnchor, setMenuAnchor] = useState(null);
    const back = backTarget(pathname);
    // Return to wherever the member came from; a page opened directly (shared link,
    // first visit) has no in-app history, so go to its parent page instead.
    const goBack = () => (key !== 'default' ? navigate(-1) : navigate(back));
    const moreActive = MORE_SECTION.includes(pathname);
    const linkClass = ({ isActive }) => (isActive ? 'on' : undefined);
    const run = (fn) => () => { setMenuAnchor(null); fn(); };

    return (
        <div className="app-shell">
            <header className="app-bar">
                <div className="app-bar__in">
                    {back && (
                        <button type="button" className="icon-btn app-bar__back" aria-label="Back" onClick={goBack}><ChevronLeft size={20} /></button>
                    )}
                    <Link to="/" className="brand" aria-label="Saturday Smashers home">
                        <img className="brand__logo" src={`${import.meta.env.BASE_URL || '/'}assets/logo.webp`} alt="" width="36" height="36" />
                        <span className="brand__name">Saturday Smashers</span>
                    </Link>
                    <nav className="top-links" aria-label="Main">
                        {[...TABS, ...EXTRA].map(item => (
                            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>{item.label}</NavLink>
                        ))}
                        {isAdmin && <NavLink to="/fund/admin" className={linkClass}>Admin console</NavLink>}
                    </nav>
                    <span className="app-bar__spacer" />
                    {isAdmin ? (
                        <button type="button" className="admin-pill" aria-label="Admin menu" aria-haspopup="menu"
                            onClick={(e) => setMenuAnchor(e.currentTarget)}>
                            <span className="admin-pill__dot" aria-hidden="true" /><span className="admin-pill__text">Admin</span>
                        </button>
                    ) : (
                        <button type="button" className="admin-pill" onClick={openSignIn}>
                            <LogIn size={16} aria-hidden="true" /><span className="admin-pill__text">Sign in</span>
                        </button>
                    )}
                    <ThemeToggle />
                </div>
            </header>

            <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
                <MenuItem onClick={run(() => navigate('/fund/admin'))}><ListItemIcon><ShieldCheck size={18} /></ListItemIcon>Admin console</MenuItem>
                <MenuItem onClick={run(() => openResults())}><ListItemIcon><ClipboardCheck size={18} /></ListItemIcon>Submit results</MenuItem>
                <MenuItem onClick={run(openAddPlayer)}><ListItemIcon><UserPlus size={18} /></ListItemIcon>Add player</MenuItem>
                <MenuItem onClick={run(signOut)}><ListItemIcon><LogOut size={18} /></ListItemIcon>Sign out</MenuItem>
            </Menu>

            <div className="app-shell__body">
                <nav className="rail" aria-label="Sections">
                    {[...TABS, ...EXTRA].map(({ to, label, short, icon: Icon, end }) => (
                        <NavLink key={to} to={to} end={end} className={linkClass}>
                            <span className="pill"><Icon size={20} aria-hidden="true" /></span>{short || label}
                        </NavLink>
                    ))}
                    {isAdmin && (
                        <NavLink to="/fund/admin" className={linkClass}>
                            <span className="pill"><ShieldCheck size={20} aria-hidden="true" /></span>Admin
                        </NavLink>
                    )}
                </nav>
                <main className="app-main" id="main">
                    <ErrorBoundary resetKey={pathname}><Outlet /></ErrorBoundary>
                </main>
            </div>

            <nav className="tab-bar" aria-label="Main tabs">
                {TABS.map(({ to, label, icon: Icon, end }) => (
                    <NavLink key={to} to={to} end={end} className={linkClass}>
                        <span className="pill"><Icon size={22} aria-hidden="true" /></span>{label}
                    </NavLink>
                ))}
                <Link to="/more" className={moreActive ? 'on' : undefined} aria-current={moreActive ? 'page' : undefined}>
                    <span className="pill"><MoreHorizontal size={22} aria-hidden="true" /></span>More
                </Link>
            </nav>
        </div>
    );
};

export default AppShell;
