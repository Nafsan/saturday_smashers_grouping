import React from 'react';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import FundPage from './FundPage';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';
import { fetchFundBalances } from '../../api/client';
import { useAdminActions } from '../../context/AdminActionsContext';

jest.mock('../../api/client');
jest.mock('../../context/AdminActionsContext', () => ({ useAdminActions: jest.fn() }));
jest.mock('../../components/TournamentCostViewerModal', () => ({ open, onClose }) => (open ? <div role="dialog" aria-label="Tournament costs"><button onClick={onClose}>Close costs</button></div> : null));
jest.mock('../../components/PaymentHistoryModal', () => ({ open, onClose }) => (open ? <div role="dialog" aria-label="Payment history"><button onClick={onClose}>Close payments</button></div> : null));
jest.mock('../../components/TrackExpensesModal', () => ({ open, players, onClose }) => (open ? <div role="dialog" aria-label="Track expenses">{players.length}<button onClick={onClose}>Close expenses</button></div> : null));
jest.mock('../../components/fund/PlayerFundSheet', () => ({ row, view, onViewChange, onClose }) => (
    <div role="dialog" aria-label={row.player_name}>
        {`view:${view || 'overview'} balance:${row.current_balance}`}
        <button onClick={() => onViewChange('payments')}>Payments tab</button>
        <button onClick={() => onViewChange('overview')}>Overview tab</button>
        <button onClick={onClose}>Close sheet</button>
    </div>
));
jest.mock('./BalanceShareDialog', () => ({ open, onClose }) => (open ? <div role="dialog" aria-label="Share balances"><button onClick={onClose}>Close share</button></div> : null));

const b = (player_name, current_balance, extra = {}) => ({ player_id: `id-${player_name}`, player_name, current_balance, days_played: 10, total_paid: 1000, total_cost: 900, is_guest: false, last_updated: '2026-12-16T08:00:00', ...extra });
const balances = [b('Zed', -912.3, { days_played: 28 }), b('Ann', 49.61), b('Dan', 780.47), b('Cat', -25.83), b('Bob', 0), b('Gus', -31.67, { is_guest: true })];

const setup = async (isAdmin = false, path = '/fund') => {
    useAdminActions.mockReturnValue({ isAdmin });
    fetchFundBalances.mockResolvedValue(balances);
    renderWithProviders(
        <MemoryRouter initialEntries={['/', path]} initialIndex={1}>
            <Routes><Route path="/" element={<p>Home page</p>} /><Route path="/fund" element={<><FundPage /><Address /></>} /></Routes>
        </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: 'Player balances' });
};
const Address = () => {
    const { search } = useLocation();
    const navigate = useNavigate();
    return <><output aria-label="address">{search}</output><button onClick={() => navigate(-1)}>Phone back</button></>;
};
const address = () => screen.getByRole('status', { name: 'address' }).textContent;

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


test('a blocked copy shows the bKash number instead', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: jest.fn().mockRejectedValue(new Error('denied')) }, configurable: true });
    await setup();
    await userEvent.click(screen.getByRole('button', { name: 'Copy bKash number' }));
    expect(await screen.findByText('Copy blocked. The number is 01521436290.')).toBeInTheDocument();
    delete navigator.clipboard;
});

test('tapping a player opens their fund sheet; switching views keeps it open', async () => {
    await setup();
    await userEvent.click(screen.getByRole('button', { name: /Zed\s*28 sessions/ }));
    const sheet = screen.getByRole('dialog', { name: 'Zed' });
    expect(sheet).toHaveTextContent('view:overview balance:-912.3');
    expect(address()).toBe('?player=zed');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Payments tab' }));
    expect(screen.getByRole('dialog', { name: 'Zed' })).toHaveTextContent('view:payments');
    expect(address()).toBe('?player=zed&view=payments');
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Zed' })).getByRole('button', { name: 'Overview tab' }));
    expect(address()).toBe('?player=zed');
});

test('the phone back gesture closes the sheet and stays on the Fund page', async () => {
    await setup();
    await userEvent.click(screen.getAllByRole('row')[2]);
    expect(screen.getByRole('dialog', { name: 'Cat' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Phone back' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Player balances' })).toBeInTheDocument();
});

test('Close leaves the sheet, and a second back then leaves the page', async () => {
    await setup();
    await userEvent.click(screen.getByRole('button', { name: /Ann\s*10 sessions/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Close sheet' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Phone back' }));
    expect(screen.getByText('Home page')).toBeInTheDocument();
});

test('a shared link opens straight to a player’s payments', async () => {
    await setup(false, '/fund?player=dan&view=payments');
    expect(screen.getByRole('dialog', { name: 'Dan' })).toHaveTextContent('view:payments balance:780.47');
    await userEvent.click(screen.getByRole('button', { name: 'Close sheet' }));
    expect(address()).toBe('');
    expect(screen.getByRole('heading', { name: 'Player balances' })).toBeInTheDocument();
});

test('an unknown player in the link opens nothing', async () => {
    await setup(false, '/fund?player=nobody');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('the phone back gesture also closes the fund tools', async () => {
    await setup();
    await userEvent.click(screen.getByRole('button', { name: /Payment history/ }));
    expect(address()).toBe('?open=payments');
    await userEvent.click(screen.getByRole('button', { name: 'Phone back' }));
    expect(screen.queryByRole('dialog', { name: 'Payment history' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Player balances' })).toBeInTheDocument();
});
