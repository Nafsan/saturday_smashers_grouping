import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PlayerFundView, { PlayerFundMetrics } from './PlayerFundView';

jest.mock('./PlayerExpenses', () => ({ playerId }) => <section aria-label="Expenses list">{`expenses of ${playerId}`}</section>);

const row = { player_id: 7, player_name: 'Fahim', current_balance: -412.5, days_played: 28, total_paid: 3000, total_cost: 3412.5, last_updated: '2026-12-16T08:00:00' };
const payments = [
    { id: 3, player_name: 'Fahim', amount: 1000, payment_date: '2026-12-12', notes: 'bKash' },
    { id: 1, player_name: 'Fahim', amount: 500, payment_date: '2026-11-02', notes: '' },
];
const ready = (over = {}) => ({ status: 'ready', row, payments, lastPaid: '2026-12-12', reload: jest.fn(), ...over });

beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 21, 10), doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask'] });
});
afterEach(() => jest.useRealTimers());

const metrics = () => within(screen.getByRole('group', { name: 'Fund at a glance' }));

test('overview leads with the balance and the last paid date, then the totals', () => {
    render(<PlayerFundView fund={ready()} view={null} onViewChange={jest.fn()} />);
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
    expect(metrics().getByText('Balance').parentElement).toHaveTextContent('Balance−৳412.50Needs to pay');
    expect(metrics().getByText('Last paid').parentElement).toHaveTextContent('Last paid12 Dec 20269 days ago');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Sessions played28Total paid৳3,000.00Total cost৳3,412.50Balance updated16 Dec 2026');
});

test('switching views asks the parent, which owns the address', async () => {
    const onViewChange = jest.fn();
    render(<PlayerFundView fund={ready()} view="overview" onViewChange={onViewChange} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Expenses' }));
    expect(onViewChange).toHaveBeenCalledWith('expenses');
});

test('payments view lists the player’s payments, newest first', () => {
    render(<PlayerFundView fund={ready()} view="payments" onViewChange={jest.fn()} />);
    const list = screen.getByRole('region', { name: 'Payments' });
    expect(list).toHaveTextContent('Payments 2');
    expect(within(list).getAllByRole('listitem').map(li => li.textContent)).toEqual(['DEC1212 Dec 2026bKash+৳1,000.00', 'NOV022 Nov 2026Payment+৳500.00']);
    expect(screen.queryByRole('group', { name: 'Fund at a glance' })).not.toBeInTheDocument();
});

test('expenses view shows the player’s expenses list', () => {
    render(<PlayerFundView fund={ready()} view="expenses" onViewChange={jest.fn()} />);
    expect(screen.getByRole('region', { name: 'Expenses list' })).toHaveTextContent('expenses of 7');
});

test('empty, loading and failed states', async () => {
    const { rerender } = render(<PlayerFundView fund={ready({ payments: [], lastPaid: null })} view="payments" onViewChange={jest.fn()} />);
    expect(screen.getByText('No payments recorded yet.')).toBeInTheDocument();

    rerender(<PlayerFundView fund={ready({ row: null, payments: [], lastPaid: null })} view="overview" onViewChange={jest.fn()} />);
    expect(screen.getByText('No fund record for this player yet.')).toBeInTheDocument();
    expect(metrics().getByText('Balance').parentElement).toHaveTextContent('–No fund record');
    expect(metrics().getByText('Last paid').parentElement).toHaveTextContent('–No payments yet');

    rerender(<PlayerFundView fund={ready({ row: null })} view="expenses" onViewChange={jest.fn()} />);
    expect(screen.getByText('No fund record for this player yet.')).toBeInTheDocument();

    rerender(<PlayerFundView fund={ready({ status: 'loading', row: null })} view="expenses" onViewChange={jest.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading expenses');

    rerender(<PlayerFundView fund={ready({ status: 'loading', row: null, lastPaid: null })} view="overview" onViewChange={jest.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    expect(metrics().getByText('Balance').parentElement).toHaveTextContent('…Loading');

    const reload = jest.fn();
    rerender(<PlayerFundView fund={ready({ status: 'failed', row: null, lastPaid: null, reload })} view="payments" onViewChange={jest.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reload).toHaveBeenCalled();
});

test('the metrics can be tapped to jump to a view', async () => {
    const onSelect = jest.fn();
    render(<PlayerFundMetrics fund={ready({ row: { ...row, current_balance: 120 } })} onSelect={onSelect} />);
    expect(screen.getByRole('button', { name: /^Balance/ })).toHaveTextContent('+৳120.00In credit');
    await userEvent.click(screen.getByRole('button', { name: /Last paid/ }));
    expect(onSelect).toHaveBeenCalledWith('payments');
    await userEvent.click(screen.getByRole('button', { name: /^Balance/ }));
    expect(onSelect).toHaveBeenCalledWith('overview');
});

test('a failed load shows in the metrics', () => {
    render(<PlayerFundMetrics fund={ready({ status: 'failed', row: null, lastPaid: null })} />);
    expect(metrics().getByText('Balance').parentElement).toHaveTextContent('Couldn’t load');
    expect(metrics().getByText('Last paid').parentElement).toHaveTextContent('Couldn’t load');
});
