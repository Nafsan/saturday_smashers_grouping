import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import PlayerProfilePage from './PlayerProfilePage';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';

jest.mock('recharts', () => ({ ...jest.requireActual('recharts'), ResponsiveContainer: ({ children }) => <div data-testid="chart">{children}</div> }));
jest.mock('./PlayerInsights', () => ({ playerId, name }) => <section aria-label="AI performance intelligence">{`${name}:${playerId}`}</section>);
jest.mock('./PlayerVideos', () => ({ name }) => <section aria-label="Videos">{`videos for ${name}`}</section>);
jest.mock('./PlayerCompare', () => ({ name, names }) => <section aria-label="Compare players">{`${name} vs ${names.length}`}</section>);
jest.mock('../../components/ShareTournamentDialog', () => ({ open, tournament }) => (open ? <div role="dialog" aria-label="Share result">{tournament.date}</div> : null));

const t = (date, groups) => ({ id: date, date, is_official: true, ranks: groups.map(([rating, players]) => ({ rank: rating === 3 ? 3 : rating, rating, players })) });
const history = [
    t('2026-12-12', [[1, ['Dipro']], [2, ['Bob']]]),
    t('2026-12-05', [[3, ['Dipro', 'Cat']], [1, ['Bob']]]),
    t('2026-11-28', [[5, ['Dipro']], [1, ['Cat']], [2, ['Bob']]]),
];
const state = {
    history,
    allPlayers: [{ id: 3, name: 'Dipro' }, { id: 4, name: 'Bob' }, { id: 5, name: 'Cat' }, { id: 6, name: 'Eve' }],
    trophyLeaderboard: [{ name: 'Dipro', trophy_count: 2 }],
};

const renderAt = (path) => renderWithProviders(
    <MemoryRouter initialEntries={[path]}><Routes><Route path="/players/:slug" element={<PlayerProfilePage />} /></Routes></MemoryRouter>,
    { state },
);

test('header shows rank, trophies and headline numbers', () => {
    renderAt('/players/dipro');
    expect(screen.getByRole('heading', { level: 1, name: 'Dipro' })).toBeInTheDocument();
    const tiles = screen.getByRole('list', { name: 'Career summary' });
    expect(within(tiles).getAllByRole('listitem').map(li => li.textContent)).toEqual(['3Total tournaments', '1Cup championships', '1Plate championships', '1stBest finish']);
    expect(screen.getByText('2 trophies')).toBeInTheDocument();
    expect(screen.getByText(/^Rank #\d$/)).toBeInTheDocument();
});

test('stats tab shows player type, insights, breakdown, distribution, cup/plate and trend', async () => {
    renderAt('/players/dipro');
    expect(screen.getByRole('region', { name: 'Player type' })).toHaveTextContent('Developing Talent');
    expect(screen.getByRole('region', { name: 'AI performance intelligence' })).toHaveTextContent('Dipro:3');
    const breakdown = screen.getByRole('region', { name: 'Achievement breakdown' });
    expect(within(breakdown).getByRole('list', { name: 'Cup' })).toHaveTextContent('Champion1Runner-up0Semi-finalist1Quarter-finalist0');
    expect(within(breakdown).getByRole('list', { name: 'Plate' })).toHaveTextContent('Champion1');
    const dist = screen.getByRole('region', { name: 'Achievement distribution' });
    expect(within(dist).getAllByRole('listitem').map(li => li.textContent)).toEqual(['Cup Champion1', 'Cup Semi-finalist1', 'Plate Champion1']);
    expect(screen.getByRole('img', { name: 'Cup 2 of 3, Plate 1 of 3' })).toBeInTheDocument();
    const trend = screen.getByRole('region', { name: 'Performance trend' });
    await userEvent.click(within(trend).getByRole('button', { name: 'All time' }));
    expect(within(trend).getByRole('button', { name: 'All time' })).toHaveAttribute('aria-pressed', 'true');
});

test('results tab lists every finish with its placing', async () => {
    renderAt('/players/dipro');
    await userEvent.click(screen.getByRole('tab', { name: 'Results' }));
    const rows = within(screen.getByRole('list', { name: 'Results' })).getAllByRole('listitem');
    expect(rows.map(r => r.querySelector('.row__main b').textContent)).toEqual(['Cup Champion', 'Cup Semi-finalist (joint)', 'Plate Champion']);
});

test('videos and compare tabs, and the tab is kept in the address', async () => {
    renderAt('/players/dipro?tab=videos');
    expect(screen.getByRole('region', { name: 'Videos' })).toHaveTextContent('videos for Dipro');
    await userEvent.click(screen.getByRole('tab', { name: 'Compare' }));
    expect(screen.getByRole('region', { name: 'Compare players' })).toHaveTextContent('Dipro vs 3');
});

test('shares the player’s latest result as a poster', async () => {
    renderAt('/players/dipro');
    await userEvent.click(screen.getByRole('button', { name: 'Share latest result' }));
    expect(screen.getByRole('dialog', { name: 'Share result' })).toHaveTextContent('2026-12-12');
});

test('a player without results gets helpful empty states', () => {
    renderAt('/players/eve');
    expect(screen.getByText('No official results yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Share latest result' })).not.toBeInTheDocument();
});

test('an unknown player link explains and links back', () => {
    renderAt('/players/nobody');
    expect(screen.getByText('Player not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'All players' })).toHaveAttribute('href', '/players');
});
