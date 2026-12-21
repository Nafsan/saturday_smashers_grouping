import { renderHook, waitFor, act } from '@testing-library/react';
import { usePlayerFund } from './usePlayerFund';
import { fetchFundBalances, fetchPaymentHistory } from '../api/client';

jest.mock('../api/client', () => ({ fetchFundBalances: jest.fn(), fetchPaymentHistory: jest.fn() }));

const rows = [{ player_id: 7, player_name: 'Fahim', current_balance: -120 }, { player_id: 8, player_name: 'A R Fahim', current_balance: 40 }];
const items = [
    { id: 1, player_name: 'Fahim', amount: 500, payment_date: '2026-11-02', notes: '' },
    { id: 2, player_name: 'A R Fahim', amount: 500, payment_date: '2026-12-19', notes: '' },
    { id: 3, player_name: 'Fahim', amount: 300, payment_date: '2026-12-12', notes: 'bKash' },
];

beforeEach(() => {
    fetchFundBalances.mockResolvedValue(rows);
    fetchPaymentHistory.mockResolvedValue({ items, total_pages: 1 });
});

test('loads the player’s balance and their own payments, with the last paid date', async () => {
    const { result } = renderHook(() => usePlayerFund('Fahim'));
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.row).toBe(rows[0]);
    expect(result.current.payments.map(p => p.id)).toEqual([3, 1]);
    expect(result.current.lastPaid).toBe('2026-12-12');
    expect(fetchPaymentHistory).toHaveBeenCalledWith(1, 100, 'Fahim');
});

test('uses a balance row it is given instead of fetching every balance', async () => {
    const { result } = renderHook(() => usePlayerFund('Fahim', rows[0]));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(fetchFundBalances).not.toHaveBeenCalled();
    expect(result.current.row).toBe(rows[0]);
});

test('a player with no fund record or payments is ready with nothing to show', async () => {
    fetchPaymentHistory.mockResolvedValue({ items: [], total_pages: 0 });
    const { result } = renderHook(() => usePlayerFund('Newcomer'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.row).toBeNull();
    expect(result.current.lastPaid).toBeNull();
});

test('reports a failure and loads again on retry', async () => {
    fetchPaymentHistory.mockRejectedValueOnce(new Error('down'));
    const { result } = renderHook(() => usePlayerFund('Fahim'));
    await waitFor(() => expect(result.current.status).toBe('failed'));
    await act(() => result.current.reload());
    expect(result.current.status).toBe('ready');
});

test('a slow answer for the previous player never overwrites the current one', async () => {
    let finishFirst;
    fetchPaymentHistory.mockImplementationOnce(() => new Promise(r => { finishFirst = r; }));
    const { result, rerender } = renderHook(({ name }) => usePlayerFund(name), { initialProps: { name: 'A R Fahim' } });
    rerender({ name: 'Fahim' });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    await act(async () => finishFirst({ items, total_pages: 1 }));
    expect(result.current.row.player_name).toBe('Fahim');
    expect(result.current.payments.every(p => p.player_name === 'Fahim')).toBe(true);
});

test('does nothing without a name', () => {
    const { result } = renderHook(() => usePlayerFund(null));
    expect(result.current.status).toBe('loading');
    expect(fetchPaymentHistory).not.toHaveBeenCalled();
});
