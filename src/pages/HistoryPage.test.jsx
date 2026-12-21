import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import HistoryPage from './HistoryPage';
import { renderWithProviders } from '../../tests/frontend/renderWithProviders';
import { useAdminActions } from '../context/AdminActionsContext';

jest.mock('../context/AdminActionsContext', () => ({ useAdminActions: jest.fn() }));
jest.mock('../components/ShareTournamentDialog', () => ({ open, tournament }) => (open ? <div role="dialog" aria-label="Share result">{tournament.date}</div> : null));
jest.mock('../components/tournaments/TournamentVideosDialog', () => ({ tournament }) => (tournament ? <div role="dialog" aria-label="Videos">{tournament.date}</div> : null));

const official = (date, winner, extra = []) => ({ id: date, date, is_official: true, ranks: [{ rank: 1, rating: 1, players: [winner] }, { rank: 2, rating: 2, players: ['Runner'] }, ...extra] });
const history = [
    official('2026-12-12', 'A R Fahim', [{ rank: 3, rating: 3, players: ['Sameen', 'Hasan'] }]),
    { id: 'f', date: '2026-12-05', is_official: false, ranks: [], description: '1. Hasib 2. Nafsan', playlist_url: 'https://youtube.com/playlist?list=x' },
    official('2026-11-28', 'Dipro'),
    ...Array.from({ length: 20 }, (_, i) => official(`2025-${String(10 - Math.floor(i / 4)).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`, 'Old')),
];

const setup = (path = '/history', isAdmin = false) => {
    const openResults = jest.fn();
    useAdminActions.mockReturnValue({ isAdmin, openResults });
    renderWithProviders(<MemoryRouter initialEntries={[path]}><HistoryPage /></MemoryRouter>, { state: { history } });
    return { openResults };
};

test('groups sessions by month, newest first, and pages through older ones', async () => {
    setup();
    expect(screen.getByRole('heading', { name: 'December 2026' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { expanded: false }).length).toBe(15);
    await userEvent.click(screen.getByRole('button', { name: /Show 8 more/ }));
    expect(screen.queryByRole('button', { name: /Show .* more/ })).not.toBeInTheDocument();
});

test('filters official and friendly sessions and searches by player', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /Friendly 1/ }));
    expect(screen.getAllByRole('button', { expanded: false })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: /All 23/ }));
    await userEvent.type(screen.getByRole('searchbox', { name: 'Find tournaments a player entered' }), 'sameen');
    const rows = screen.getAllByRole('button', { expanded: false });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent('Won by A R Fahim');
    await userEvent.clear(screen.getByRole('searchbox'));
    await userEvent.type(screen.getByRole('searchbox'), 'nobody');
    expect(screen.getByText('No tournaments match')).toBeInTheDocument();
});

test('a linked session opens expanded with its standings and share action', async () => {
    setup('/history?t=2026-12-12');
    const row = screen.getByRole('button', { expanded: true });
    expect(row).toHaveTextContent('Won by A R Fahim');
    const standings = screen.getByRole('list', { name: 'Standings for Sat 12 Dec' });
    expect(within(standings).getByText('=3rd')).toBeInTheDocument();
    expect(within(standings).getByRole('link', { name: 'Hasan' })).toHaveAttribute('href', '/players/hasan');
    await userEvent.click(screen.getByRole('button', { name: 'Share result' }));
    expect(screen.getByRole('dialog', { name: 'Share result' })).toHaveTextContent('2026-12-12');
    expect(screen.queryByRole('button', { name: 'Edit results' })).not.toBeInTheDocument();
});

test('a friendly shows its notes, videos and details', async () => {
    const { openResults } = setup();
    await userEvent.click(screen.getByRole('button', { name: /Friendly session/ }));
    expect(screen.getByText('1. Hasib 2. Nafsan')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Watch videos' }));
    expect(screen.getByRole('dialog', { name: 'Videos' })).toHaveTextContent('2026-12-05');
    await userEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(openResults).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-12-05' }));
});

test('admins can edit official results', async () => {
    const { openResults } = setup('/history?t=2026-11-28', true);
    await userEvent.click(screen.getByRole('button', { name: 'Edit results' }));
    expect(openResults).toHaveBeenCalledWith(expect.objectContaining({ date: '2026-11-28' }));
    await userEvent.click(screen.getByRole('button', { name: /Won by Dipro/ }));
    expect(screen.queryByRole('button', { name: 'Edit results' })).not.toBeInTheDocument();
});

describe('scrolling to a linked tournament', () => {
    let scrolled;
    beforeEach(() => {
        scrolled = [];
        Element.prototype.scrollIntoView = jest.fn(function into(opts) { scrolled.push([this.id, opts]); });
    });

    test('a link to one tournament scrolls straight to it', () => {
        setup('/history?t=2025-10-02');
        expect(scrolled).toEqual([['tournament-2025-10-02', { block: 'start', behavior: 'smooth' }]]);
    });

    test('opening history without a link stays at the top', () => {
        setup('/history');
        expect(scrolled).toEqual([]);
    });
});
