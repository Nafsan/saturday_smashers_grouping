import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PlayerExpenses from './PlayerExpenses';
import { fetchPlayerTournamentCosts, fetchPlayerMiscCosts } from '../../api/client';
import { prefetchPlayerExpenses, clearExpensesCache } from '../../api/playerExpensesCache';

jest.mock('../../api/client', () => ({ fetchPlayerTournamentCosts: jest.fn(), fetchPlayerMiscCosts: jest.fn() }));

const tourney = (page, total_pages = 2) => ({
    page, total_pages, total: 3,
    items: [{ tournament_date: page === 1 ? '2026-12-12' : '2026-11-28', venue_cost: 100, ball_cost: 20, common_misc_cost: 5, player_specific_cost: page === 1 ? 15 : 0, description: page === 1 ? 'Racket' : '', total_cost: 140 }],
});
const misc = (page, total_pages = 2) => ({
    page, total_pages, total: 2,
    items: [{ id: page, cost_date: page === 1 ? '2026-12-01' : null, cost_name: page === 1 ? 'Trophy' : null, cost_amount: 50 }],
});

beforeEach(() => {
    clearExpensesCache();
    fetchPlayerTournamentCosts.mockImplementation(async (id, page) => tourney(page));
    fetchPlayerMiscCosts.mockImplementation(async (id, page) => misc(page));
});

test('lists each tournament share with its breakdown, and other costs', async () => {
    render(<PlayerExpenses playerId={7} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading expenses');
    const tournaments = await screen.findByRole('region', { name: 'Tournament costs' });
    expect(fetchPlayerTournamentCosts).toHaveBeenCalledWith(7, 1);
    expect(tournaments).toHaveTextContent('Tournament costs 3');
    expect(tournaments).toHaveTextContent('12 Dec 2026Venue ৳100.00 · Balls ৳20.00 · Extras ৳5.00Player-specific ৳15.00 (Racket)৳140.00');
    expect(screen.getByRole('region', { name: 'Other costs' })).toHaveTextContent('Trophy1 Dec 2026৳50.00');
});

test('pages through tournament and other costs separately', async () => {
    render(<PlayerExpenses playerId={7} />);
    const tournaments = await screen.findByRole('region', { name: 'Tournament costs' });
    await userEvent.click(within(tournaments).getByRole('button', { name: 'Go to page 2' }));
    await waitFor(() => expect(tournaments).toHaveTextContent('28 Nov 2026'));
    const others = screen.getByRole('region', { name: 'Other costs' });
    await userEvent.click(within(others).getByRole('button', { name: 'Go to page 2' }));
    await waitFor(() => expect(others).toHaveTextContent('Other costNo date'));
});

test('a player with no costs sees an empty state', async () => {
    fetchPlayerTournamentCosts.mockResolvedValue({ items: [], total: 0, page: 1, total_pages: 0 });
    fetchPlayerMiscCosts.mockResolvedValue({ items: [], total: 0, page: 1, total_pages: 0 });
    render(<PlayerExpenses playerId={7} />);
    expect(await screen.findByText('No tournament costs found.')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Other costs' })).not.toBeInTheDocument();
});

test('a failed load explains and retries', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    fetchPlayerTournamentCosts.mockRejectedValueOnce(new Error('down'));
    render(<PlayerExpenses playerId={7} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('region', { name: 'Tournament costs' })).toBeInTheDocument();
    error.mockRestore();
});

test('a failed page change is logged and keeps the current page', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(<PlayerExpenses playerId={7} />);
    const tournaments = await screen.findByRole('region', { name: 'Tournament costs' });
    fetchPlayerTournamentCosts.mockRejectedValueOnce(new Error('down'));
    await userEvent.click(within(tournaments).getByRole('button', { name: 'Go to page 2' }));
    await waitFor(() => expect(error).toHaveBeenCalledWith('Error loading tournament costs:', expect.any(Error)));
    expect(tournaments).toHaveTextContent('12 Dec 2026');
    error.mockRestore();
});

test('uses expenses already fetched in the background, without asking the server again', async () => {
    prefetchPlayerExpenses(7);
    render(<PlayerExpenses playerId={7} />);
    expect(await screen.findByRole('region', { name: 'Tournament costs' })).toHaveTextContent('12 Dec 2026');
    expect(fetchPlayerTournamentCosts).toHaveBeenCalledTimes(1);
    expect(fetchPlayerMiscCosts).toHaveBeenCalledTimes(1);
});
