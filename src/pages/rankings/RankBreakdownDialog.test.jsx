import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import RankBreakdownDialog from './RankBreakdownDialog';

const history = [
    { date: '2026-12-12', ranks: [{ rank: 1, rating: 1, players: ['Ann'] }] },
    { date: '2026-12-05', ranks: [{ rank: 3, rating: 3, players: ['Ann', 'Bob'] }] },
];
const ann = { name: 'Ann', rank: 1, playedCount: 2, average: 2, weightedAverage: 1.89, bestRating: 1, ranks: [1, 3], isTied: true, tieInfo: 'Ranked above Bob due to alphabetical order' };

const renderDialog = (player, onClose = jest.fn()) => render(
    <MemoryRouter><RankBreakdownDialog player={player} history={history} onClose={onClose} /></MemoryRouter>,
);

test('explains a ranked player’s average, recent results and tiebreak', async () => {
    const onClose = jest.fn();
    renderDialog(ann, onClose);
    const dialog = screen.getByRole('dialog', { name: 'Ann · rank #1' });
    expect(dialog).toHaveTextContent('Played2');
    expect(dialog).toHaveTextContent('Counted2');
    expect(dialog).toHaveTextContent('Average2.00');
    expect(dialog).toHaveTextContent('Weighted1.89');
    expect(dialog).toHaveTextContent('Best1');
    expect(screen.getByText('Sat 12 Dec 2026')).toBeInTheDocument();
    expect(dialog).toHaveTextContent('Average = (1 + 3) / 2 = 4 / 2 = 2.00');
    expect(dialog).toHaveTextContent('(1 × 1) + (3 × 0.8) = 1.89');
    expect(dialog).toHaveTextContent('Ranked above Bob due to alphabetical order');
    expect(screen.getByRole('link', { name: 'View profile' })).toHaveAttribute('href', '/players/ann');
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
});

test('players without results get a short note and no tiebreak block', () => {
    renderDialog({ name: 'Eve', playedCount: 0, average: 1000, weightedAverage: 1000, bestRating: 1000, ranks: [] });
    expect(screen.getByRole('dialog', { name: 'Eve' })).toHaveTextContent('hasn’t played an official tournament yet');
    expect(screen.queryByText(/Tiebreak/)).not.toBeInTheDocument();
});

test('renders nothing without a player', () => {
    renderDialog(null);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
