import React from 'react';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toPng } from 'html-to-image';
import GroupDisplay from './GroupDisplay';
import { renderWithProviders } from '../../tests/frontend/renderWithProviders';

jest.mock('html-to-image', () => ({ toPng: jest.fn() }));

const p = (name, average) => ({ name, average, weightedAverage: average, bestRating: 1, playedCount: 3 });
const twelve = ['A1', 'B1', 'B2', 'A2', 'A3', 'B3', 'B4', 'A4', 'A5', 'B5', 'B6', 'A6'].map((n, i) => p(n, i + 1));
const groups = {
    groupA: twelve.filter(x => x.name.startsWith('A')),
    groupB: twelve.filter(x => x.name.startsWith('B')),
};
const state = {
    isGroupsGenerated: true,
    groups,
    rankedPlayers: twelve,
    selectedPlayers: twelve.map(x => x.name),
    tournamentDate: '2026-12-19',
    groupGenerationMethod: 'snake',
};

test('shows both groups with seeds and averages, the knockout rounds and the ranking breakdown', () => {
    renderWithProviders(<GroupDisplay />, { state });
    expect(screen.getByRole('heading', { name: "This Week's Groups" })).toBeInTheDocument();
    const groupA = screen.getByRole('heading', { name: 'Group A' }).parentElement;
    expect(within(groupA).getAllByRole('listitem').map(li => li.textContent)).toEqual(['#1A1(1.0)', '#2A2(4.0)', '#3A3(5.0)', '#4A4(8.0)', '#5A5(9.0)', '#6A6(12.0)']);
    expect(screen.getByRole('heading', { name: /Cup Round/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Plate Round/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Ranking Breakdown' })).toBeInTheDocument();
});

test('going back asks first, then discards the draft', async () => {
    const { store } = renderWithProviders(<GroupDisplay />, { state });
    await userEvent.click(screen.getByRole('button', { name: /Back/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(store.getState().app.isGroupsGenerated).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: /Back/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Discard & Go Back' }));
    expect(store.getState().app).toMatchObject({ isGroupsGenerated: false, selectedPlayers: [] });
});

test('switching the method to random offers a reshuffle', async () => {
    const { store } = renderWithProviders(<GroupDisplay />, { state });
    await userEvent.selectOptions(screen.getByRole('combobox'), 'random');
    expect(store.getState().app.groupGenerationMethod).toBe('random');
    await userEvent.click(screen.getByRole('button', { name: /Shuffle/ }));
    expect(store.getState().app.isGroupsGenerated).toBe(true);
});

test('exports the groups as an image', async () => {
    toPng.mockResolvedValue('data:image/png;base64,AAA');
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderWithProviders(<GroupDisplay />, { state });
    await userEvent.click(screen.getByRole('button', { name: /Export/ }));
    await userEvent.click(screen.getByRole('menuitem', { name: /Groups/ }));
    await waitFor(() => expect(toPng).toHaveBeenCalled());
    await waitFor(() => expect(click).toHaveBeenCalled());
});

test('the share dialog lets members choose which parts to share', async () => {
    renderWithProviders(<GroupDisplay />, { state });
    await userEvent.click(screen.getByRole('button', { name: /^Share$/ }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('checkbox', { name: /Groups/ })).toBeChecked();
    await userEvent.click(within(dialog).getByRole('checkbox', { name: 'Ranking Breakdown' }));
    expect(within(dialog).getByRole('checkbox', { name: 'Ranking Breakdown' })).toBeChecked();
});
