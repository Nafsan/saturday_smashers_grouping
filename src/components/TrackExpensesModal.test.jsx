import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TrackExpensesModal from './TrackExpensesModal';
import { fetchPlayerTournamentCosts, fetchPlayerMiscCosts } from '../api/client';

jest.mock('../api/client', () => ({ fetchPlayerTournamentCosts: jest.fn(), fetchPlayerMiscCosts: jest.fn() }));

const players = [{ player_id: 1, player_name: 'Dipro' }, { player_id: 2, player_name: 'Hasan' }];
const tourney = (page, total_pages = 2) => ({
    page, total_pages, total: 3,
    items: [{ tournament_date: '2026-12-12', venue_cost: 100, ball_cost: 20, common_misc_cost: 5, player_specific_cost: page === 1 ? 15 : 0, total_cost: 140 }],
});
const misc = (page, total_pages = 2) => ({
    page, total_pages, total: 2,
    items: [{ id: page, cost_date: page === 1 ? '2026-12-01' : null, cost_name: page === 1 ? 'Trophy' : null, cost_amount: 50 }],
});

beforeEach(() => {
    fetchPlayerTournamentCosts.mockImplementation(async (id, page) => tourney(page));
    fetchPlayerMiscCosts.mockImplementation(async (id, page) => misc(page));
});

test('opened for one player, it shows that player straight away', async () => {
    render(<TrackExpensesModal open onClose={jest.fn()} players={players} initialPlayerId={2} />);
    expect(screen.getByRole('combobox', { name: 'Select Player' })).toHaveValue('Hasan');
    await waitFor(() => expect(fetchPlayerTournamentCosts).toHaveBeenCalledWith(2, 1));
    expect(fetchPlayerMiscCosts).toHaveBeenCalledWith(2, 1);
    expect(await screen.findByText('Specific: ৳15.00')).toBeInTheDocument();
    expect(screen.getByText('Trophy')).toBeInTheDocument();
});

test('opened from the fund tools, it waits for a player to be chosen', async () => {
    render(<TrackExpensesModal open onClose={jest.fn()} players={players} />);
    expect(screen.getByRole('combobox', { name: 'Select Player' })).toHaveValue('');
    expect(fetchPlayerTournamentCosts).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('combobox', { name: 'Select Player' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Dipro' }));
    await waitFor(() => expect(fetchPlayerTournamentCosts).toHaveBeenCalledWith(1, 1));
});

test('pages through tournament and other costs separately', async () => {
    render(<TrackExpensesModal open onClose={jest.fn()} players={players} initialPlayerId={1} />);
    await screen.findByText('Trophy');
    const [tourneyPages, miscPages] = screen.getAllByRole('navigation');
    await userEvent.click(within(tourneyPages).getByRole('button', { name: 'Go to page 2' }));
    await waitFor(() => expect(fetchPlayerTournamentCosts).toHaveBeenLastCalledWith(1, 2));
    await userEvent.click(within(miscPages).getByRole('button', { name: 'Go to page 2' }));
    await waitFor(() => expect(fetchPlayerMiscCosts).toHaveBeenLastCalledWith(1, 2));
    expect(await screen.findByText('N/A')).toBeInTheDocument();
});

test('a player with no costs sees an empty state', async () => {
    fetchPlayerTournamentCosts.mockResolvedValue({ items: [], total: 0, page: 1, total_pages: 0 });
    fetchPlayerMiscCosts.mockResolvedValue({ items: [], total: 0, page: 1, total_pages: 0 });
    render(<TrackExpensesModal open onClose={jest.fn()} players={players} initialPlayerId={1} />);
    expect(await screen.findByText('No tournament costs found.')).toBeInTheDocument();
});

test('load failures are logged without breaking the dialog', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(<TrackExpensesModal open onClose={jest.fn()} players={players} initialPlayerId={1} />);
    await screen.findByText('Trophy');
    fetchPlayerTournamentCosts.mockRejectedValue(new Error('down'));
    fetchPlayerMiscCosts.mockRejectedValue(new Error('down'));
    const [tourneyPages, miscPages] = screen.getAllByRole('navigation');
    await userEvent.click(within(tourneyPages).getByRole('button', { name: 'Go to page 2' }));
    await userEvent.click(within(miscPages).getByRole('button', { name: 'Go to page 2' }));
    await waitFor(() => expect(error).toHaveBeenCalledTimes(2));
    error.mockRestore();
});

test('a failed first load is logged', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    fetchPlayerTournamentCosts.mockRejectedValue(new Error('down'));
    render(<TrackExpensesModal open onClose={jest.fn()} players={players} initialPlayerId={1} />);
    await waitFor(() => expect(error).toHaveBeenCalledWith('Error loading costs:', expect.any(Error)));
    error.mockRestore();
});

test('closing clears the selection for next time', async () => {
    const onClose = jest.fn();
    const { rerender } = render(<TrackExpensesModal open onClose={onClose} players={players} initialPlayerId={1} />);
    await screen.findByText('Trophy');
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
    rerender(<TrackExpensesModal open={false} onClose={onClose} players={players} />);
    rerender(<TrackExpensesModal open onClose={onClose} players={players} />);
    expect(screen.getByRole('combobox', { name: 'Select Player' })).toHaveValue('');
});
