import React, { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Provider, useSelector } from 'react-redux';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { Analytics } from '@vercel/analytics/react';
// Global tokens and shared UI styles load first so page styles can refine them.
import './styles/global.scss';
import { store } from './store/store';
import { ToastProvider } from './context/ToastContext';
import { AdminActionsProvider } from './context/AdminActionsContext';
import { createAppTheme } from './theme/muiTheme';
import { PALETTES } from './theme/tokens';
import { useResolvedTheme } from './theme/useResolvedTheme';
import { useInitialData } from './hooks/useInitialData';
import { routerBasename, upgradeLegacyHashUrl } from './utils/routerBase';
import AppShell from './components/shell/AppShell';
import LoadingSpinner from './components/LoadingSpinner';
import ErrorBoundary from './components/ErrorBoundary';
import HomePage from './pages/home/HomePage';
import HistoryPage from './pages/HistoryPage';
import MorePage from './pages/MorePage';
import RankingsPage from './pages/rankings/RankingsPage';
import PlayersPage from './pages/players/PlayersPage';
import PlayerProfilePage from './pages/players/PlayerProfilePage';
import { FixturePage } from './pages/LegacyPages';

const FundPage = React.lazy(() => import('./pages/fund/FundPage'));
const AdminConsole = React.lazy(() => import('./components/AdminConsole'));
const NationalRanking = React.lazy(() => import('./components/NationalRanking'));
const GttEloCalculator = React.lazy(() => import('./components/GttEloCalculator'));
const ClubTournaments = React.lazy(() => import('./components/ClubTournaments'));

const AppRoutes = () => {
    useInitialData();
    const { pathname } = useLocation();
    return (
        // Last-resort net: a crash in the shell itself shows a recovery card, never a blank screen.
        <ErrorBoundary resetKey={pathname}>
        <React.Suspense fallback={<LoadingSpinner />}>
            <Routes>
                {/* Hidden tools keep their own layout. */}
                <Route path="/gtt-elo-calculator" element={<GttEloCalculator />} />
                <Route path="/club-tournaments" element={<ClubTournaments />} />
                <Route element={<AppShell />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/history" element={<HistoryPage />} />
                    <Route path="/rankings" element={<RankingsPage />} />
                    <Route path="/players" element={<PlayersPage />} />
                    <Route path="/players/:slug" element={<PlayerProfilePage />} />
                    <Route path="/fixture" element={<FixturePage />} />
                    <Route path="/fund" element={<FundPage />} />
                    <Route path="/fund/admin" element={<AdminConsole />} />
                    <Route path="/national-ranking" element={<NationalRanking />} />
                    <Route path="/more" element={<MorePage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>
        </React.Suspense>
        </ErrorBoundary>
    );
};

const ThemedApp = () => {
    // Old /#/page links (shared, bookmarked, installed) become clean /page addresses before the router reads them.
    useState(() => upgradeLegacyHashUrl());
    useEffect(() => {
        // Same for an old link pasted into a tab that already has the app open: tell the router to re-read the address.
        const onHashChange = () => { if (upgradeLegacyHashUrl()) window.dispatchEvent(new PopStateEvent('popstate')); };
        window.addEventListener('hashchange', onHashChange);
        return () => window.removeEventListener('hashchange', onHashChange);
    }, []);
    const preference = useSelector(state => state.app.theme);
    const mode = useResolvedTheme(preference);
    const theme = useMemo(() => createAppTheme(mode), [mode]);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', mode);
        document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', PALETTES[mode].bg));
    }, [mode]);

    return (
        <ThemeProvider theme={theme}>
            <CssBaseline />
            <ToastProvider>
                <BrowserRouter basename={routerBasename(import.meta.env.BASE_URL)}>
                    <AdminActionsProvider>
                        <AppRoutes />
                    </AdminActionsProvider>
                </BrowserRouter>
            </ToastProvider>
        </ThemeProvider>
    );
};

const App = () => (
    <Provider store={store}>
        <ThemedApp />
        <Analytics />
    </Provider>
);

export default App;
