import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMediaQuery } from '@mui/material';
import TrackExpensesModal from './TrackExpensesModal';

jest.mock('@mui/material', () => ({ ...jest.requireActual('@mui/material'), useMediaQuery: jest.fn(() => false) }));
jest.mock('./fund/PlayerExpenses', () => ({ playerId }) => <section aria-label="Expenses">{`expenses of ${playerId}`}</section>);

const players = [{ player_id: 1, player_name: 'Dipro' }, { player_id: 2, player_name: 'Hasan' }];

test('waits for a player to be chosen, then lists that player’s expenses', async () => {
    render(<TrackExpensesModal open onClose={jest.fn()} players={players} />);
    expect(screen.getByRole('combobox', { name: 'Select Player' })).toHaveValue('');
    expect(screen.queryByRole('region', { name: 'Expenses' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Select Player' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Hasan' }));
    expect(screen.getByRole('region', { name: 'Expenses' })).toHaveTextContent('expenses of 2');
});

test('closing clears the choice for next time', async () => {
    const onClose = jest.fn();
    const { rerender } = render(<TrackExpensesModal open onClose={onClose} players={players} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Select Player' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Dipro' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
    rerender(<TrackExpensesModal open={false} onClose={onClose} players={players} />);
    rerender(<TrackExpensesModal open onClose={onClose} players={players} />);
    expect(screen.getByRole('combobox', { name: 'Select Player' })).toHaveValue('');
});

test('works at phone width, and clearing the choice hides the list', async () => {
    useMediaQuery.mockReturnValue(true);
    render(<TrackExpensesModal open onClose={jest.fn()} players={[...players, { player_id: 3 }]} />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Select Player' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Dipro' }));
    expect(screen.getByRole('region', { name: 'Expenses' })).toBeInTheDocument();
    // Escape clears the choice (clearOnEscape).
    await userEvent.type(screen.getByRole('combobox', { name: 'Select Player' }), '{Escape}{Escape}');
    expect(screen.queryByRole('region', { name: 'Expenses' })).not.toBeInTheDocument();
    useMediaQuery.mockReturnValue(false);
});
