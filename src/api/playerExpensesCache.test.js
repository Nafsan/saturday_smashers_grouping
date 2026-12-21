import { loadFirstExpensesPage, prefetchPlayerExpenses, clearExpensesCache } from './playerExpensesCache';
import { fetchPlayerTournamentCosts, fetchPlayerMiscCosts } from './client';

jest.mock('./client', () => ({ fetchPlayerTournamentCosts: jest.fn(), fetchPlayerMiscCosts: jest.fn() }));

const T = { items: [{ tournament_date: '2026-12-12' }], page: 1, total_pages: 1, total: 1 };
const M = { items: [], page: 1, total_pages: 0, total: 0 };

beforeEach(() => {
    clearExpensesCache();
    fetchPlayerTournamentCosts.mockResolvedValue(T);
    fetchPlayerMiscCosts.mockResolvedValue(M);
});

test('a prefetch is reused when the Expenses view asks for the same player', async () => {
    prefetchPlayerExpenses(7);
    expect(fetchPlayerTournamentCosts).toHaveBeenCalledWith(7, 1);
    expect(fetchPlayerMiscCosts).toHaveBeenCalledWith(7, 1);
    await expect(loadFirstExpensesPage(7)).resolves.toEqual([T, M]);
    expect(fetchPlayerTournamentCosts).toHaveBeenCalledTimes(1);
});

test('each player has their own entry', async () => {
    prefetchPlayerExpenses(7);
    await loadFirstExpensesPage(8);
    expect(fetchPlayerTournamentCosts.mock.calls).toEqual([[7, 1], [8, 1]]);
});

test('old data is fetched again after a minute, and a retry always fetches fresh', async () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    await loadFirstExpensesPage(7);
    now.mockReturnValue(1_000_000 + 59_000);
    await loadFirstExpensesPage(7);
    expect(fetchPlayerTournamentCosts).toHaveBeenCalledTimes(1);
    now.mockReturnValue(1_000_000 + 61_000);
    await loadFirstExpensesPage(7);
    expect(fetchPlayerTournamentCosts).toHaveBeenCalledTimes(2);
    await loadFirstExpensesPage(7, { fresh: true });
    expect(fetchPlayerTournamentCosts).toHaveBeenCalledTimes(3);
    now.mockRestore();
});

test('a failed fetch is forgotten so the next request tries again, and a prefetch failure stays silent', async () => {
    fetchPlayerTournamentCosts.mockRejectedValueOnce(new Error('down'));
    prefetchPlayerExpenses(7);
    await expect(loadFirstExpensesPage(7)).rejects.toThrow('down');
    await expect(loadFirstExpensesPage(7)).resolves.toEqual([T, M]);
    expect(fetchPlayerTournamentCosts).toHaveBeenCalledTimes(2);
});

test('nothing is fetched without a player', () => {
    prefetchPlayerExpenses(undefined);
    expect(fetchPlayerTournamentCosts).not.toHaveBeenCalled();
});
