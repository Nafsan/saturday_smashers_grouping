import { fetchPlayerTournamentCosts, fetchPlayerMiscCosts } from './client';

// Long enough to cover opening a player and switching to Expenses; short enough that new costs show up.
const FRESH_FOR_MS = 60_000;
const cache = new Map();

/**
 * First page of a player's tournament and other costs, shared between a background prefetch
 * (when their fund sheet opens) and the Expenses view, so the two never fetch twice.
 */
export const loadFirstExpensesPage = (playerId, { fresh = false } = {}) => {
    const hit = cache.get(playerId);
    if (!fresh && hit && Date.now() - hit.at < FRESH_FOR_MS) return hit.promise;
    const promise = Promise.all([fetchPlayerTournamentCosts(playerId, 1), fetchPlayerMiscCosts(playerId, 1)]);
    cache.set(playerId, { promise, at: Date.now() });
    // Forget failures so the next request tries again.
    promise.catch(() => { if (cache.get(playerId)?.promise === promise) cache.delete(playerId); });
    return promise;
};

/** Starts loading a player's expenses in the background; any error is left for the Expenses view. */
export const prefetchPlayerExpenses = (playerId) => {
    if (playerId === undefined || playerId === null) return;
    loadFirstExpensesPage(playerId).catch(() => {});
};

export const clearExpensesCache = () => cache.clear();
