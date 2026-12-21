import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import PlayersPage from './PlayersPage';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';

const t = (date, groups) => ({ date, is_official: true, ranks: groups.map(([rating, players]) => ({ rank: rating, rating, players })) });
const state = {
    history: [t('2026-12-12', [[1, ['Ann']], [2, ['Bob']]]), t('2026-12-05', [[1, ['Bob']], [2, ['Ann']], [3, ['Dan']]])],
    allPlayers: [{ name: 'Bob' }, { name: 'Ann' }, { name: 'Dan' }, { name: 'Eve' }, { name: 'Gus', is_guest: true }],
    trophyLeaderboard: [{ name: 'Ann', trophy_count: 3 }],
};

test('lists members alphabetically, then guests, with rank and trophies', () => {
    renderWithProviders(<MemoryRouter><PlayersPage /></MemoryRouter>, { state });
    expect(screen.getByRole('heading', { name: 'Players' })).toBeInTheDocument();
    expect(screen.getByText('4 members · 1 guest')).toBeInTheDocument();
    const links = within(screen.getByRole('list', { name: 'All players' })).getAllByRole('link');
    expect(links.map(l => l.querySelector('b').textContent)).toEqual(['Ann', 'Bob', 'Dan', 'Eve', 'Gus']);
    expect(links[0]).toHaveAttribute('href', '/players/ann');
    expect(links[0]).toHaveTextContent('Rank #1 · 2 played');
    expect(links[0]).toHaveTextContent('3');
    expect(links[2]).toHaveTextContent('New · 1 played');
    expect(links[3]).toHaveTextContent('No official results');
    expect(links[4]).toHaveTextContent('Guest');
});

test('search filters and explains when nobody matches', async () => {
    renderWithProviders(<MemoryRouter><PlayersPage /></MemoryRouter>, { state });
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search players' }), 'an');
    expect(within(screen.getByRole('list', { name: 'All players' })).getAllByRole('link')).toHaveLength(2);
    await userEvent.type(screen.getByRole('searchbox'), 'zz');
    expect(screen.getByText('No player called “anzz”')).toBeInTheDocument();
});
