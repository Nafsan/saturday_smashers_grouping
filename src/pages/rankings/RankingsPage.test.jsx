import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import RankingsPage from './RankingsPage';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';

jest.mock('./RankBreakdownDialog', () => ({ player, onClose }) => (player ? <div role="dialog" aria-label="Breakdown">{player.name}<button onClick={onClose}>Close breakdown</button></div> : null));

const t = (date, groups) => ({ id: date, date, is_official: true, ranks: groups.map(([rating, players]) => ({ rank: rating, rating, players })) });
const history = [
    t('2026-12-12', [[1, ['Ann']], [2, ['Bob']], [3, ['Cat']]]),
    t('2026-12-05', [[1, ['Bob']], [2, ['Ann']], [3, ['Dan']]]),
    t('2026-11-28', [[1, ['Cat']], [2, ['Ann', 'Bob']]]),
];
const state = {
    history,
    allPlayers: [{ name: 'Ann' }, { name: 'Bob' }, { name: 'Cat' }, { name: 'Dan' }, { name: 'Eve' }, { name: 'Gus', is_guest: true }],
    trophyLeaderboard: [{ name: 'Ann', trophy_count: 4, tournaments_played: 3 }],
};

const renderPage = () => renderWithProviders(<MemoryRouter><RankingsPage /></MemoryRouter>, { state });

test('shows the ranked table with medals, trophies, ties and movement', () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Rankings' })).toBeInTheDocument();
    expect(screen.getByText(/After Sat 12 Dec 2026 · 3 official tournaments/)).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Ranked players' });
    const rows = within(list).getAllByRole('button');
    expect(rows.map(r => r.querySelector('.row__main b').textContent)).toEqual(['Ann', 'Bob', 'Cat']);
    expect(rows[0]).toHaveTextContent('3 played · 4 trophies');
    expect(rows[0]).toHaveTextContent('▲1');
    expect(rows[1]).toHaveTextContent('▼1');
    expect(rows[2]).toHaveTextContent('NEW');
    // On phones the tie marker sits in the meta line so the name keeps its room.
    expect(rows[0].querySelector('.row__main').textContent).toBe('Anntie3 played · 4 trophies');
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(table).getByRole('columnheader', { name: 'Weighted' })).toBeInTheDocument();
});

test('switches between ranked, new, inactive and guest players', async () => {
    renderPage();
    const tabs = screen.getByRole('tablist', { name: 'Player groups' });
    expect(within(tabs).getAllByRole('tab').map(t => t.textContent)).toEqual(['Ranked3', 'New1', 'Inactive1', 'Guests1']);
    await userEvent.click(within(tabs).getByRole('tab', { name: /New/ }));
    expect(screen.getByRole('list', { name: 'New players' })).toHaveTextContent('Dan');
    await userEvent.click(within(tabs).getByRole('tab', { name: /Inactive/ }));
    expect(screen.getByRole('list', { name: 'Inactive players' })).toHaveTextContent('Eve');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await userEvent.click(within(tabs).getByRole('tab', { name: /Guests/ }));
    expect(screen.getByRole('list', { name: 'Guest players' })).toHaveTextContent('Gus');
});

test('search narrows the list and explains when nobody matches', async () => {
    renderPage();
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search players' }), 'bo');
    expect(within(screen.getByRole('list', { name: 'Ranked players' })).getAllByRole('button')).toHaveLength(1);
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(screen.getByText('Nobody matches “bozzz”')).toBeInTheDocument();
});

test('tapping a player opens the breakdown, from the list or the table', async () => {
    renderPage();
    await userEvent.click(within(screen.getByRole('list', { name: 'Ranked players' })).getAllByRole('button')[1]);
    expect(screen.getByRole('dialog', { name: 'Breakdown' })).toHaveTextContent('Bob');
    await userEvent.click(screen.getByRole('button', { name: 'Close breakdown' }));
    await userEvent.click(within(screen.getByRole('table')).getByRole('button', { name: 'Cat' }));
    expect(screen.getByRole('dialog', { name: 'Breakdown' })).toHaveTextContent('Cat');
});

test('explains how rankings are calculated', async () => {
    renderPage();
    await userEvent.click(screen.getByText('How rankings are calculated'));
    expect(screen.getByText(/Ratings range from 1-8, where 1 is the best/)).toBeVisible();
    expect(screen.getByText(/Alphabetical/)).toBeInTheDocument();
});

test('an empty club shows a helpful message', () => {
    renderWithProviders(<MemoryRouter><RankingsPage /></MemoryRouter>, { state: { history: [], allPlayers: [] } });
    expect(screen.getByText('Nobody here yet')).toBeInTheDocument();
});
