import React from 'react';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import FundPage from './FundPage';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';
import { fetchFundBalances } from '../../api/client';
import { useAdminActions } from '../../context/AdminActionsContext';

jest.mock('../../api/client');
jest.mock('../../context/AdminActionsContext', () => ({ useAdminActions: jest.fn() }));
jest.mock('../../components/TournamentCostViewerModal', () => ({ open, onClose }) => (open ? <div role="dialog" aria-label="Tournament costs"><button onClick={onClose}>Close costs</button></div> : null));
jest.mock('../../components/PaymentHistoryModal', () => ({ open, onClose, initialPlayer }) => (open ? <div role="dialog" aria-label="Payment history">for:{initialPlayer || 'everyone'}<button onClick={onClose}>Close payments</button></div> : null));
jest.mock('../../components/TrackExpensesModal', () => ({ open, players, onClose, initialPlayerId }) => (open ? <div role="dialog" aria-label="Track expenses">{players.length} for:{players.find(p => p.player_id === initialPlayerId)?.player_name || 'nobody yet'}<button onClick={onClose}>Close expenses</button></div> : null));
jest.mock('./BalanceShareDialog', () => ({ open, onClose }) => (open ? <div role="dialog" aria-label="Share balances"><button onClick={onClose}>Close share</button></div> : null));

const b = (player_name, current_balance, extra = {}) => ({ player_id: `id-${player_name}`, player_name, current_balance, days_played: 10, total_paid: 1000, total_cost: 900, is_guest: false, last_updated: '2026-12-16T08:00:00', ...extra });
const balances = [b('Zed', -912.3, { days_played: 28 }), b('Ann', 49.61), b('Dan', 780.47), b('Cat', -25.83), b('Bob', 0), b('Gus', -31.67, { is_guest: true })];

const setup = async (isAdmin = false) => {
    useAdminActions.mockReturnValue({ isAdmin });
    fetchFundBalances.mockResolvedValue(balances);
    renderWithProviders(<MemoryRouter><FundPage /></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Player balances' });
};

test('leads with how many players are positive and negative', async () => {
    await setup();
    expect(screen.getByRole('button', { name: /2 Positive balance/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /2 Negative balance/ })).toBeInTheDocument();
    expect(screen.getByText('5 members · 1 settled at ৳0 · 1 guest listed separately')).toBeInTheDocument();
    expect(screen.getByText('Balances updated 16 Dec 2026')).toBeInTheDocument();
});

test('lists negative balances first in their own section with signed amounts', async () => {
    await setup();
    const sections = screen.getAllByRole('list', { name: /balance|Settled/ });
    expect(sections.map(s => s.getAttribute('aria-label'))).toEqual(['Negative balance', 'Positive balance', 'Settled at ৳0']);
    expect(within(sections[0]).getAllByRole('button').map(r => r.textContent)).toEqual(['Zed28 sessions−৳912.30', 'Cat10 sessions−৳25.83']);
    expect(within(sections[1]).getAllByRole('button')[1]).toHaveTextContent('+৳780.47');
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')[1]).toHaveTextContent('ZedNegative−৳912.30');
});

test('the hero tiles and segment filter the list', async () => {
    await setup();
    await userEvent.click(screen.getByRole('button', { name: /Negative balance/ }));
    expect(screen.getByRole('button', { name: /Negative balance/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('list', { name: /balance|Settled/ })).toHaveLength(1);
    const seg = screen.getByRole('group', { name: 'Filter balances' });
    await userEvent.click(within(seg).getByRole('button', { name: /Guests/ }));
    expect(screen.getByRole('list', { name: 'Guest balances' })).toHaveTextContent('Gus');
    await userEvent.click(within(seg).getByRole('button', { name: /Positive/ }));
    expect(screen.getByRole('list', { name: 'Positive balance' })).toHaveTextContent('Ann');
    await userEvent.click(screen.getByRole('button', { name: /Positive balance/ }));
    expect(screen.getAllByRole('list', { name: /balance|Settled/ })).toHaveLength(3);
});

test('search and sort change the list', async () => {
    await setup();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Sort balances' }), 'name');
    const list = screen.getByRole('list', { name: 'Player balances' });
    expect(within(list).getAllByRole('button').map(r => r.querySelector('b').textContent)).toEqual(['Ann', 'Bob', 'Cat', 'Dan', 'Zed']);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search players' }), 'zz');
    expect(screen.getByText('No players match')).toBeInTheDocument();
});

test('tapping a player shows their details and links to expenses', async () => {
    await setup();
    await userEvent.click(screen.getByRole('button', { name: /Zed\s*28 sessions/ }));
    const dialog = screen.getByRole('dialog', { name: 'Zed' });
    expect(dialog).toHaveTextContent('Negative balance');
    expect(dialog).toHaveTextContent('Total paid৳1,000.00');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Track expenses' }));
    expect(await screen.findByRole('dialog', { name: 'Track expenses' })).toHaveTextContent('6 for:Zed');
});

test('the fund tools open payments and expenses for everyone, even after a player view', async () => {
    await setup();
    await userEvent.click(screen.getByRole('button', { name: /Zed\s*28 sessions/ }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Zed' })).getByRole('button', { name: 'Payments' }));
    expect(await screen.findByRole('dialog', { name: 'Payment history' })).toHaveTextContent('for:Zed');
    await userEvent.click(screen.getByRole('button', { name: 'Close payments' }));
    await userEvent.click(screen.getByRole('button', { name: /Payment history/ }));
    expect(screen.getByRole('dialog', { name: 'Payment history' })).toHaveTextContent('for:everyone');
    await userEvent.click(screen.getByRole('button', { name: 'Close payments' }));
    await userEvent.click(screen.getByRole('button', { name: /Track expenses/ }));
    expect(screen.getByRole('dialog', { name: 'Track expenses' })).toHaveTextContent('for:nobody yet');
});

test('opens the record views and the share dialog', async () => {
    await setup();
    await userEvent.click(screen.getByRole('button', { name: /Tournament costs/ }));
    expect(screen.getByRole('dialog', { name: 'Tournament costs' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Payment history/ }));
    expect(screen.getByRole('dialog', { name: 'Payment history' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Share balances' }));
    expect(screen.getByRole('dialog', { name: 'Share balances' })).toBeInTheDocument();
});

test('copies the bKash number', async () => {
    const writeText = jest.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await setup();
    await userEvent.click(screen.getByRole('button', { name: 'Copy bKash number' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('01521436290'));
    expect(await screen.findByText('bKash number copied')).toBeInTheDocument();
    delete navigator.clipboard;
});

test('admins get record payment and admin console shortcuts', async () => {
    await setup(true);
    expect(screen.getByRole('link', { name: /Record payment/ })).toHaveAttribute('href', '/fund/admin?tab=payment');
    expect(screen.getByRole('link', { name: /Admin console/ })).toHaveAttribute('href', '/fund/admin');
});

test('a failed load explains and retries', async () => {
    useAdminActions.mockReturnValue({ isAdmin: false });
    fetchFundBalances.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(balances);
    renderWithProviders(<MemoryRouter><FundPage /></MemoryRouter>);
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Player balances' })).toBeInTheDocument();
});

test('every dialog closes again', async () => {
    await setup();
    for (const [open, close] of [[/Tournament costs/, 'Close costs'], [/Payment history/, 'Close payments'], [/Track expenses/, 'Close expenses'], [/Download balances image/, 'Close share']]) {
        await userEvent.click(screen.getByRole('button', { name: open }));
        await userEvent.click(screen.getByRole('button', { name: close }));
        expect(screen.queryByRole('button', { name: close })).not.toBeInTheDocument();
    }
});

test('the player details link to payments and close', async () => {
    await setup();
    await userEvent.click(screen.getByRole('button', { name: /Ann\s*10 sessions/ }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Ann' })).getByRole('button', { name: 'Payments' }));
    expect(await screen.findByRole('dialog', { name: 'Payment history' })).toHaveTextContent('for:Ann');
    await userEvent.click(screen.getByRole('button', { name: 'Close payments' }));
    await userEvent.click(screen.getAllByRole('row')[2]);
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

test('a blocked copy shows the bKash number instead', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: jest.fn().mockRejectedValue(new Error('denied')) }, configurable: true });
    await setup();
    await userEvent.click(screen.getByRole('button', { name: 'Copy bKash number' }));
    expect(await screen.findByText('Copy blocked. The number is 01521436290.')).toBeInTheDocument();
    delete navigator.clipboard;
});
