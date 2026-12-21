import React from 'react';
import { waitFor } from '@testing-library/react';
import { useInitialData } from './useInitialData';
import { renderWithProviders } from '../../tests/frontend/renderWithProviders';
import * as api from '../api/client';

jest.mock('../api/client');

const Probe = () => { useInitialData(); return null; };

test('loads players, then history, plus fund, attendance and trophy data, once', async () => {
    api.fetchPlayers.mockResolvedValue([{ id: 1, name: 'Dipro', is_guest: false }]);
    api.fetchHistory.mockResolvedValue([{ id: 't', date: '2026-12-12', ranks: [] }]);
    api.fetchFundSettings.mockResolvedValue({ next_tournament_date: '2026-12-19' });
    api.fetchDaysPlayedComparison.mockResolvedValue([{ player_name: 'Dipro', days_played: 3 }]);
    api.fetchTrophyLeaderboard.mockResolvedValue([{ name: 'Dipro', trophy_count: 1 }]);
    const { store } = renderWithProviders(<Probe />);
    await waitFor(() => expect(store.getState().app.status).toBe('succeeded'));
    expect(api.fetchPlayers.mock.invocationCallOrder[0]).toBeLessThan(api.fetchHistory.mock.invocationCallOrder[0]);
    expect(store.getState().app).toMatchObject({
        allPlayers: [{ name: 'Dipro' }],
        fundSettings: { next_tournament_date: '2026-12-19' },
        daysPlayedData: [{ player_name: 'Dipro' }],
        trophyLeaderboard: [{ name: 'Dipro' }],
    });
    expect(api.fetchPlayers).toHaveBeenCalledTimes(1);
});

test('does not refetch when data is already loaded', () => {
    renderWithProviders(<Probe />, { state: { status: 'succeeded' } });
    expect(api.fetchPlayers).not.toHaveBeenCalled();
});
