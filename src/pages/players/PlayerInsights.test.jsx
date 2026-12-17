import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PlayerInsights from './PlayerInsights';
import { fetchPlayerInsights } from '../../api/client';

jest.mock('../../api/client');

const insight = {
    archetype: 'Elite Cup Contender', headline: 'Dipro holds a 100% Cup qualification rate.', form_score: 83,
    momentum: 'Steady', consistency: 'Rock Solid',
    metrics: { cup_qual_rate: '100%', relegation_rate: '0%', peer_competitor: 'Nafsan (7 Shared Levels)', total_tournaments: '22' },
    key_insights: [
        { category: 'strength', title: 'Cup Qualification Record', text: 'Qualified in 22 of 22.' },
        { category: 'form_trend', title: 'Recent Form', text: 'Form score 83.' },
        { category: 'growth', title: 'Group Stage Goal', text: 'Keep winning groups.' },
    ],
};

test('generates insights on demand and shows every part', async () => {
    fetchPlayerInsights.mockResolvedValue(insight);
    render(<PlayerInsights playerId={3} name="Dipro" />);
    expect(screen.getByText(/AI-powered summary of Dipro/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Generate insights' }));
    expect(fetchPlayerInsights).toHaveBeenCalledWith(3);
    expect(await screen.findByText('Elite Cup Contender')).toBeInTheDocument();
    expect(screen.getByText('“Dipro holds a 100% Cup qualification rate.”')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'Form rating' })).toHaveAttribute('aria-valuenow', '83');
    expect(screen.getByText('Momentum: Steady')).toBeInTheDocument();
    expect(screen.getByText('Consistency: Rock Solid')).toBeInTheDocument();
    expect(screen.getByText('Nafsan (7 Shared Levels)')).toBeInTheDocument();
    expect(screen.getByText('Group Stage Goal')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Regenerate' })).toBeInTheDocument();
});

test('older responses with only a headline and summary still show', async () => {
    fetchPlayerInsights.mockResolvedValue({ insight: 'Solid season.', performance_summary: 'Form 60/100.' });
    render(<PlayerInsights playerId={3} name="Dipro" />);
    await userEvent.click(screen.getByRole('button', { name: 'Generate insights' }));
    expect(await screen.findByText('“Solid season.”')).toBeInTheDocument();
    expect(screen.getByText('Form 60/100.')).toBeInTheDocument();
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
});

test('explains a failure so it can be retried', async () => {
    fetchPlayerInsights.mockRejectedValue(new Error('500'));
    render(<PlayerInsights playerId={3} name="Dipro" />);
    await userEvent.click(screen.getByRole('button', { name: 'Generate insights' }));
    expect(await screen.findByText('Couldn’t generate insights. Try again in a moment.')).toBeInTheDocument();
});

test('players without a saved record cannot request insights', () => {
    render(<PlayerInsights playerId={undefined} name="Temp" />);
    expect(screen.getByRole('button', { name: 'Generate insights' })).toBeDisabled();
});
