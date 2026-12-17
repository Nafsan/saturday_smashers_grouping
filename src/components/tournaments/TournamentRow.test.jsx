import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import TournamentRow from './TournamentRow';

const official = { id: 'a', date: '2026-11-28', is_official: true, ranks: [{ rank: 1, rating: 1, players: ['Dipro'] }, { rank: 2, rating: 2, players: ['Abdullah Fahim'] }] };
const friendly = { id: 'b', date: '2026-12-05', is_official: false, ranks: [], playlist_url: 'https://youtube.com/playlist?list=x' };

test('links an official tournament to its history entry with its winner and chip', () => {
    render(<MemoryRouter><TournamentRow tournament={official} to="/history?t=2026-11-28" /></MemoryRouter>);
    const link = screen.getByRole('link', { name: /Won by Dipro/ });
    expect(link).toHaveAttribute('href', '/history?t=2026-11-28');
    expect(link).toHaveTextContent('NOV');
    expect(link).toHaveTextContent('28');
    expect(link).toHaveTextContent('Runner-up Abdullah Fahim · 2 players');
    expect(link).toHaveTextContent('Official');
    expect(screen.queryByLabelText('Has videos')).not.toBeInTheDocument();
});

test('a friendly with videos is a toggle button when given a click handler', async () => {
    const onToggle = jest.fn();
    render(<TournamentRow tournament={friendly} onToggle={onToggle} expanded={false} />);
    const button = screen.getByRole('button', { name: /Friendly session/ });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByLabelText('Has videos')).toBeInTheDocument();
    expect(button).toHaveTextContent('Friendly');
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledWith(friendly);
});
