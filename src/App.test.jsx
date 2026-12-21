import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import * as api from './api/client';

jest.mock('./api/client');
jest.mock('@vercel/analytics/react', () => ({ Analytics: () => null }));
jest.mock('./components/ShareTournamentDialog', () => () => null);
jest.mock('./components/UnofficialTournamentDialog', () => () => null);
jest.mock('./components/GttEloCalculator', () => () => <p>Elo calculator</p>);
jest.mock('./pages/fund/FundPage', () => () => <h1>Fund page</h1>);
jest.mock('./components/AdminConsole', () => () => <h1>Admin console page</h1>);
jest.mock('./components/NationalRanking', () => () => <h1>National ranking page</h1>);
jest.mock('./components/ClubTournaments', () => () => <p>Club tournaments</p>);
jest.mock('./utils/cookieUtils', () => ({
    ...jest.requireActual('./utils/cookieUtils'),
    isAdminAuthenticated: () => false,
    refreshAdminSession: jest.fn().mockResolvedValue(false),
}));

beforeEach(() => {
    window.history.replaceState(null, '', '/');
    api.fetchPlayers.mockResolvedValue([{ id: 1, name: 'Dipro', is_guest: false }]);
    api.fetchHistory.mockResolvedValue([{ id: 't', date: '2026-12-12', is_official: true, ranks: [{ rank: 1, rating: 1, players: ['Dipro'] }] }]);
    api.fetchFundSettings.mockResolvedValue({ next_tournament_date: '2099-12-19' });
    api.fetchDaysPlayedComparison.mockResolvedValue([]);
    api.fetchTrophyLeaderboard.mockResolvedValue([]);
});

test('loads club data and shows the home page inside the app shell', async () => {
    render(<App />);
    expect(await screen.findByRole('region', { name: 'Next session' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /Latest result/ })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main tabs' })).toBeInTheDocument();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
});

test('the tabs move between pages', async () => {
    render(<App />);
    await screen.findByRole('region', { name: 'Next session' });
    const tabs = screen.getByRole('navigation', { name: 'Main tabs' });
    await userEvent.click(within(tabs).getByRole('link', { name: 'More' }));
    expect(await screen.findByRole('heading', { name: 'More' })).toBeInTheDocument();
    await userEvent.click(within(tabs).getByRole('link', { name: 'Fund' }));
    expect(await screen.findByRole('heading', { name: 'Fund page' })).toBeInTheDocument();
});

test('choosing dark in More repaints the document', async () => {
    render(<App />);
    await screen.findByRole('region', { name: 'Next session' });
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Main tabs' })).getByRole('link', { name: 'More' }));
    await userEvent.click(within(await screen.findByRole('group', { name: 'Theme' })).getByRole('button', { name: 'Dark' }));
    await waitFor(() => expect(document.documentElement.getAttribute('data-theme')).toBe('dark'));
});

test('hidden tools stay outside the app shell', async () => {
    window.history.replaceState(null, '', '/gtt-elo-calculator');
    render(<App />);
    expect(await screen.findByText('Elo calculator')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Main tabs' })).not.toBeInTheDocument();
});

test('unknown addresses go to the home page', async () => {
    window.history.replaceState(null, '', '/nowhere');
    render(<App />);
    expect(await screen.findByRole('region', { name: 'Next session' })).toBeInTheDocument();
});

test.each([
    ['/fund/admin', 'Admin console page'],
    ['/national-ranking', 'National ranking page'],
])('%s opens inside the shell', async (path, heading) => {
    window.history.replaceState(null, '', path);
    render(<App />);
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main tabs' })).toBeInTheDocument();
});

test('the hidden club tournaments page keeps its own layout', async () => {
    window.history.replaceState(null, '', '/club-tournaments');
    render(<App />);
    expect(await screen.findByText('Club tournaments')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Main tabs' })).not.toBeInTheDocument();
});

test('addresses have no # in them, and old #/ links still open the right page', async () => {
    window.history.replaceState(null, '', '/#/national-ranking');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'National ranking page' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/national-ranking');
    expect(window.location.hash).toBe('');
});

test('an old #/ link opened while the app is already running also lands on the right page', async () => {
    render(<App />);
    expect(await screen.findByRole('region', { name: 'Next session' })).toBeInTheDocument();
    window.location.hash = '#/fund/admin';
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    expect(await screen.findByRole('heading', { name: 'Admin console page' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/fund/admin');
    expect(window.location.hash).toBe('');
});
