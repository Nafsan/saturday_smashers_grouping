import { exactPayments, lastPaidDate, sinceLabel, findBalance } from './playerFund';

const pay = (id, player_name, payment_date, amount = 500) => ({ id, player_name, payment_date, amount, notes: '' });

test('keeps only the named player, newest first', () => {
    const items = [pay(1, 'Fahim', '2026-10-01T00:00:00'), pay(2, 'A R Fahim', '2026-12-01'), pay(3, 'Fahim', '2026-12-12'), pay(4, 'Fahim', '2026-11-02')];
    expect(exactPayments(items, 'Fahim').map(p => p.id)).toEqual([3, 4, 1]);
    expect(exactPayments(undefined, 'Fahim')).toEqual([]);
});

test('the last paid date is the newest payment, or null without any', () => {
    expect(lastPaidDate([pay(3, 'X', '2026-12-12T09:30:00'), pay(1, 'X', '2026-10-01')])).toBe('2026-12-12');
    expect(lastPaidDate([])).toBeNull();
});

test('describes how long ago a date was', () => {
    const now = new Date(2026, 11, 21, 15);
    expect(sinceLabel('2026-12-21', now)).toBe('Today');
    expect(sinceLabel('2026-12-20', now)).toBe('Yesterday');
    expect(sinceLabel('2026-12-12', now)).toBe('9 days ago');
    expect(sinceLabel('2026-10-21', now)).toBe('2 months ago');
    expect(sinceLabel('2026-11-20', now)).toBe('1 month ago');
    expect(sinceLabel('2025-11-01', now)).toBe('1 year ago');
    expect(sinceLabel('2023-01-01', now)).toBe('3 years ago');
    expect(sinceLabel(null, now)).toBe('');
});

test('finds a player’s balance row by exact name', () => {
    const rows = [{ player_name: 'A R Fahim', current_balance: 10 }, { player_name: 'Fahim', current_balance: -5 }];
    expect(findBalance(rows, 'Fahim')).toBe(rows[1]);
    expect(findBalance(rows, 'Nobody')).toBeNull();
    expect(findBalance(null, 'Fahim')).toBeNull();
});
