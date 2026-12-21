import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PlayerCompare from './PlayerCompare';

jest.mock('recharts', () => {
    const actual = jest.requireActual('recharts');
    return { ...actual, ResponsiveContainer: ({ children }) => <div data-testid="chart">{children}</div> };
});

const history = [
    { date: '2026-12-12', ranks: [{ rank: 1, players: ['Ann'] }, { rank: 2, players: ['Bob'] }, { rank: 3, players: ['Cat', 'Dan'] }, { rank: 5, players: ['Eve', 'Fay'] }] },
];
const names = ['Ann', 'Bob', 'Cat', 'Dan', 'Eve', 'Fay'];

test('adds up to four players to compare against this player', async () => {
    render(<PlayerCompare name="Ann" names={names} history={history} />);
    const picker = screen.getByRole('group', { name: 'Players to compare' });
    for (const n of ['Bob', 'Cat', 'Dan', 'Eve']) await userEvent.click(within(picker).getByRole('button', { name: n }));
    expect(within(picker).getByRole('button', { name: 'Fay' })).toBeDisabled();
    expect(within(picker).getByRole('button', { name: 'Bob' })).toHaveAttribute('aria-pressed', 'true');
    const legend = screen.getByRole('list', { name: 'Lines' });
    expect(within(legend).getAllByRole('listitem').map(li => li.textContent)).toEqual(['Ann', 'Bob', 'Cat', 'Dan', 'Eve']);
    await userEvent.click(within(picker).getByRole('button', { name: 'Bob' }));
    expect(within(legend).getAllByRole('listitem')).toHaveLength(4);
    expect(within(picker).getByRole('button', { name: 'Fay' })).toBeEnabled();
    expect(within(picker).queryByRole('button', { name: 'Ann' })).not.toBeInTheDocument();
});

test('switches the time range', async () => {
    render(<PlayerCompare name="Ann" names={names} history={history} />);
    const range = screen.getByRole('group', { name: 'Time range' });
    expect(within(range).getByRole('button', { name: 'Last 10' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(within(range).getByRole('button', { name: 'All time' }));
    expect(within(range).getByRole('button', { name: 'All time' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('chart')).toBeInTheDocument();
});
