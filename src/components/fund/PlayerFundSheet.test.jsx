import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMediaQuery } from '@mui/material';
import PlayerFundSheet from './PlayerFundSheet';
import { usePlayerFund } from '../../hooks/usePlayerFund';
import { prefetchPlayerExpenses } from '../../api/playerExpensesCache';

jest.mock('../../hooks/usePlayerFund', () => ({ usePlayerFund: jest.fn() }));
jest.mock('../../api/playerExpensesCache', () => ({ prefetchPlayerExpenses: jest.fn() }));
jest.mock('@mui/material', () => ({ ...jest.requireActual('@mui/material'), useMediaQuery: jest.fn() }));
jest.mock('./PlayerFundView', () => ({ fund, view, onViewChange, label }) => (
    <div aria-label={label} role="region">
        {`view:${view || 'overview'} payments:${fund.payments.length}`}
        <button type="button" onClick={() => onViewChange('payments')}>Payments</button>
    </div>
));

const row = { player_id: 7, player_name: 'Fahim', current_balance: -412.5 };

beforeEach(() => {
    usePlayerFund.mockReturnValue({ status: 'ready', row, payments: [{ id: 1 }], lastPaid: '2026-12-12', reload: jest.fn() });
    useMediaQuery.mockReturnValue(false);
});

test('one sheet holds the player’s name, balance and every view', async () => {
    const onViewChange = jest.fn();
    render(<PlayerFundSheet row={row} view="expenses" onViewChange={onViewChange} onClose={jest.fn()} />);
    const sheet = screen.getByRole('dialog', { name: 'Fahim' });
    expect(sheet).toHaveTextContent('−৳412.50');
    expect(screen.getByRole('region', { name: 'Fahim’s fund' })).toHaveTextContent('view:expenses payments:1');
    expect(usePlayerFund).toHaveBeenCalledWith('Fahim', row);
    await userEvent.click(screen.getByRole('button', { name: 'Payments' }));
    expect(onViewChange).toHaveBeenCalledWith('payments');
    expect(sheet.closest('.player-sheet')).not.toHaveClass('player-sheet--phone');
});

test('on phones it is a bottom sheet with a grab handle, and Close closes it', async () => {
    useMediaQuery.mockReturnValue(true);
    const onClose = jest.fn();
    render(<PlayerFundSheet row={row} view={null} onViewChange={jest.fn()} onClose={onClose} />);
    expect(document.querySelector('.player-sheet')).toHaveClass('player-sheet--phone');
    expect(document.querySelector('.player-sheet__grip')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
});

test('renders nothing without a player', () => {
    render(<PlayerFundSheet row={null} view={null} onViewChange={jest.fn()} onClose={jest.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('opens on the overview straight away and loads expenses in the background', () => {
    render(<PlayerFundSheet row={row} view={null} onViewChange={jest.fn()} onClose={jest.fn()} />);
    expect(screen.getByRole('region', { name: 'Fahim’s fund' })).toHaveTextContent('view:overview');
    expect(prefetchPlayerExpenses).toHaveBeenCalledWith(7);
});
