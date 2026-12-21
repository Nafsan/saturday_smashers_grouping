import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import HomePage from './HomePage';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';
import { useAdminActions } from '../../context/AdminActionsContext';

jest.mock('../../api/client');
jest.mock('../../context/AdminActionsContext', () => ({ useAdminActions: jest.fn() }));
jest.mock('../../components/ShareTournamentDialog', () => ({ open, tournament, onClose }) => (
    open ? <div role="dialog" aria-label="Share result">{tournament.date}<button onClick={onClose}>Close share</button></div> : null
));

const history = [
    { id: 'f', date: '2026-12-05', is_official: false, ranks: [], playlist_url: 'https://youtube.com/playlist?list=x' },
    { id: 'o', date: '2026-12-12', is_official: true, ranks: [
        { rank: 1, rating: 1, players: ['A R Fahim'] }, { rank: 2, rating: 2, players: ['Hasan'] },
        { rank: 3, rating: 3, players: ['Sameen', 'Abdullah Fahim'] }, { rank: 5, rating: 4, players: ['Ahsan'] },
    ] },
    { id: 'p', date: '2026-11-28', is_official: true, ranks: [{ rank: 1, rating: 1, players: ['Dipro'] }] },
];
const state = {
    status: 'succeeded',
    history,
    allPlayers: [{ name: 'Dipro', is_guest: false }, { name: 'Hasan', is_guest: false }, { name: 'Guest', is_guest: true }],
    trophyLeaderboard: [
        { name: 'Dipro', trophy_count: 12, tournaments_played: 22 }, { name: 'A R Fahim', trophy_count: 8, tournaments_played: 17 },
        { name: 'Abdullah', trophy_count: 5, tournaments_played: 17 }, { name: 'Rahat', trophy_count: 4, tournaments_played: 4 },
    ],
    daysPlayedData: [{ player_name: 'Nafsan', days_played: 145 }, { player_name: 'Sameen', days_played: 118 }],
    fundSettings: { next_tournament_date: '2026-12-19' },
};

const setup = (over = {}, isAdmin = false) => {
    const openResults = jest.fn();
    useAdminActions.mockReturnValue({ isAdmin, openResults });
    renderWithProviders(<MemoryRouter><HomePage /></MemoryRouter>, { state: { ...state, ...over } });
    return { openResults };
};

beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 17, 10), doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask'] });
});

test('names the page for screen readers like every other page', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Saturday Smashers' })).toHaveClass('sr-only');
});

test('summarises the club in three numbers', () => {
    setup();
    const strip = screen.getByRole('list', { name: 'Club summary' });
    expect(within(strip).getAllByRole('listitem').map(li => li.textContent)).toEqual(['3Tournaments', '2Players', '2This month']);
});

test('shows the latest official result as a podium and opens the share poster', async () => {
    setup();
    const card = screen.getByRole('region', { name: /Latest result/ });
    expect(within(card).getByRole('heading')).toHaveTextContent('Latest result · Sat 12 Dec');
    expect(within(card).getByRole('link', { name: 'A R Fahim' })).toHaveAttribute('href', '/players/a-r-fahim');
    expect(within(card).getByText('Sameen')).toBeInTheDocument();
    expect(within(card).getByText('5 players · official')).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: /Full standings/ })).toHaveAttribute('href', '/history?t=2026-12-12');
    await userEvent.click(within(card).getByRole('button', { name: 'Share result poster' }));
    expect(screen.getByRole('dialog', { name: 'Share result' })).toHaveTextContent('2026-12-12');
    await userEvent.click(screen.getByRole('button', { name: 'Close share' }));
    expect(screen.queryByRole('dialog', { name: 'Share result' })).not.toBeInTheDocument();
});

test('lists the other recent sessions with links into history', () => {
    setup();
    const recent = screen.getByRole('region', { name: 'Recent tournaments' });
    const rows = within(recent).getAllByRole('link').filter(l => l.classList.contains('tournament-row'));
    expect(rows.map(r => r.getAttribute('href'))).toEqual(['/history?t=2026-12-05', '/history?t=2026-11-28']);
    expect(within(recent).getByRole('link', { name: 'All 3 ›' })).toHaveAttribute('href', '/history');
});

test('hall of fame and most sessions link to player profiles', () => {
    setup();
    const hof = screen.getByRole('region', { name: 'Trophy hall of fame' });
    expect(within(hof).getByRole('link', { name: /12\s*Dipro/ })).toHaveAttribute('href', '/players/dipro');
    expect(within(hof).getByRole('link', { name: /Rahat/ })).toHaveAttribute('href', '/players/rahat');
    const sessions = screen.getByRole('region', { name: 'Most sessions played' });
    expect(within(sessions).getByText('Nafsan')).toBeInTheDocument();
    expect(within(sessions).getByText('145')).toBeInTheDocument();
});

test('most sessions shows the top six and expands to every player', async () => {
    const many = Array.from({ length: 8 }, (_, i) => ({ player_name: `P${i}`, days_played: 80 - i }));
    setup({ daysPlayedData: many });
    const card = screen.getByRole('region', { name: 'Most sessions played' });
    expect(within(card).getAllByRole('listitem')).toHaveLength(6);
    await userEvent.click(within(card).getByRole('button', { name: 'Show all 8' }));
    expect(within(card).getAllByRole('listitem')).toHaveLength(8);
    await userEvent.click(within(card).getByRole('button', { name: 'Show top 6' }));
    expect(within(card).getAllByRole('listitem')).toHaveLength(6);
});

test('admins can submit results from the next-session card', async () => {
    const { openResults } = setup({}, true);
    await userEvent.click(screen.getByRole('button', { name: 'Submit results' }));
    expect(openResults).toHaveBeenCalledWith();
});

test('shows a loading state until results arrive', () => {
    setup({ status: 'loading' });
    expect(screen.getByRole('status', { name: 'Loading club data' })).toBeInTheDocument();
    expect(screen.queryByText('No results yet')).not.toBeInTheDocument();
});

test('explains a failed load and retries it', async () => {
    const { fetchHistory } = require('../../api/client');
    fetchHistory.mockResolvedValue([]);
    setup({ status: 'failed' });
    expect(screen.getByText('Couldn’t load the results')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(fetchHistory).toHaveBeenCalled();
});

test('new clubs without results see a friendly empty state', () => {
    setup({ history: [], trophyLeaderboard: [], daysPlayedData: [] });
    expect(screen.getByText('No results yet')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Trophy hall of fame' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Most sessions played' })).not.toBeInTheDocument();
});
