import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import PlayerProfilePage from './PlayerProfilePage';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';
import { usePlayerFund } from '../../hooks/usePlayerFund';
import { prefetchPlayerExpenses } from '../../api/playerExpensesCache';

const fundRow = { player_id: 3, player_name: 'Dipro', current_balance: -412.5, days_played: 28, total_paid: 3000, total_cost: 3412.5 };
beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 21, 10), doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask'] });
    usePlayerFund.mockReturnValue({
        status: 'ready', row: fundRow, lastPaid: '2026-12-12', reload: jest.fn(),
        payments: [{ id: 9, player_name: 'Dipro', amount: 1000, payment_date: '2026-12-12', notes: 'bKash' }],
    });
});
afterEach(() => jest.useRealTimers());

jest.mock('recharts', () => ({ ...jest.requireActual('recharts'), ResponsiveContainer: ({ children }) => <div data-testid="chart">{children}</div> }));
jest.mock('./PlayerInsights', () => ({ playerId, name }) => <section aria-label="AI performance intelligence">{`${name}:${playerId}`}</section>);
jest.mock('./PlayerVideos', () => ({ name }) => <section aria-label="Videos">{`videos for ${name}`}</section>);
jest.mock('./PlayerCompare', () => ({ name, names }) => <section aria-label="Compare players">{`${name} vs ${names.length}`}</section>);
jest.mock('../../hooks/usePlayerFund', () => ({ usePlayerFund: jest.fn() }));
jest.mock('../../api/playerExpensesCache', () => ({ prefetchPlayerExpenses: jest.fn() }));
jest.mock('../../components/fund/PlayerExpenses', () => ({ playerId }) => <section aria-label="Expenses list">{`expenses of ${playerId}`}</section>);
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

test('stats tab shows insights, breakdown, distribution, cup/plate and trend (no player type card)', async () => {
    renderAt('/players/dipro');
    expect(screen.queryByRole('region', { name: 'Player type' })).not.toBeInTheDocument();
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

test('the header shows the current balance and last paid date at a glance', () => {
    renderAt('/players/dipro');
    expect(usePlayerFund).toHaveBeenCalledWith('Dipro');
    const glance = within(screen.getByRole('group', { name: 'Fund at a glance' }));
    expect(glance.getByRole('button', { name: /^Balance/ })).toHaveTextContent('Balance−৳412.50Needs to pay');
    expect(glance.getByRole('button', { name: /Last paid/ })).toHaveTextContent('Last paid12 Dec 20269 days ago');
});

test('tapping last paid opens the Fund tab on payments; the tab switches between views', async () => {
    renderAt('/players/dipro');
    await userEvent.click(screen.getByRole('button', { name: /Last paid/ }));
    expect(screen.getByRole('tab', { name: 'Fund' })).toHaveAttribute('aria-selected', 'true');
    const fund = screen.getByRole('region', { name: 'Fund' });
    expect(within(fund).getByRole('tab', { name: 'Payments' })).toHaveAttribute('aria-selected', 'true');
    expect(within(fund).getByRole('region', { name: 'Payments' })).toHaveTextContent('bKash+৳1,000.00');
    await userEvent.click(within(fund).getByRole('tab', { name: 'Expenses' }));
    expect(within(fund).getByRole('region', { name: 'Expenses list' })).toHaveTextContent('expenses of 3');
    await userEvent.click(within(fund).getByRole('tab', { name: 'Overview' }));
    expect(within(fund).getByRole('tabpanel')).toHaveTextContent('Sessions played28');
    await userEvent.click(screen.getByRole('button', { name: /^Balance/ }));
    expect(within(screen.getByRole('region', { name: 'Fund' })).getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
});

test('expenses start loading in the background once the Fund tab is open, not before', async () => {
    renderAt('/players/dipro');
    expect(prefetchPlayerExpenses).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('tab', { name: 'Fund' }));
    expect(prefetchPlayerExpenses).toHaveBeenCalledWith(3);
    expect(within(screen.getByRole('region', { name: 'Fund' })).getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
});

test('a link can open the Fund tab on a view directly', () => {
    renderAt('/players/dipro?tab=fund&view=expenses');
    expect(screen.getByRole('region', { name: 'Expenses list' })).toBeInTheDocument();
});
