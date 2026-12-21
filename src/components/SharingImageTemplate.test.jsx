import React from 'react';
import { render, screen, within } from '@testing-library/react';
import SharingImageTemplate from './SharingImageTemplate';

const ranks = [
    { rank: 1, rating: 1, players: ['A R Fahim'] },
    { rank: 2, rating: 2, players: ['Hasan'] },
    { rank: 3, rating: 3, players: ['Sameen', 'Abdullah Fahim'] },
    { rank: 5, rating: 4, players: ['Ahsan', 'Chinmoy'] },
    { rank: 7, rating: 5, players: ['Riaz'] },
    { rank: 8, rating: 6, players: ['Nipon'] },
    { rank: 9, rating: 7, players: ['Eftekhar', 'Ronie'] },
];

test('overall poster shows the club logo, date, turnout and every Cup and Plate placing', () => {
    render(<SharingImageTemplate tournamentDate="2026-12-12" sharingMode="overall" ranks={ranks} logoUrl="data:logo" />);
    const poster = screen.getByRole('img', { name: 'Tournament results poster for Saturday 12 December 2026' });
    expect(within(poster).getByAltText('Saturday Smashers')).toHaveAttribute('src', 'data:logo');
    expect(poster).toHaveTextContent('Saturday · 12 December 2026 · 10 players');
    const cup = within(poster).getByRole('region', { name: 'Cup' });
    expect(within(cup).getByText('Champion').nextSibling).toHaveTextContent('A R Fahim');
    expect(cup).toHaveTextContent('Semi-finalistsSameenAbdullah Fahim');
    expect(cup).toHaveTextContent('Quarter-finalistsAhsanChinmoy');
    const plate = within(poster).getByRole('region', { name: 'Plate' });
    expect(plate).toHaveTextContent('ChampionRiaz');
    expect(plate).toHaveTextContent('Runner-upNipon');
    expect(plate).toHaveTextContent('Semi-finalistsEftekharRonie');
    expect(within(poster).queryByTestId('spotlight')).not.toBeInTheDocument();
});

test('player spotlight shows the photo, the placing and highlights the name', () => {
    render(<SharingImageTemplate tournamentDate="2026-12-12" sharingMode="own" ranks={ranks} highlightPlayer="Hasan" playerAvatar="data:me" logoUrl="data:logo" />);
    const spot = screen.getByTestId('spotlight');
    expect(within(spot).getByAltText('Hasan')).toHaveAttribute('src', 'data:me');
    expect(spot).toHaveTextContent('HasanCup Runner-up');
    expect(screen.getByText('Hasan', { selector: '.highlight' })).toBeInTheDocument();
});

test('a spotlight player who did not place still gets a card, and the default logo path is used', () => {
    render(<SharingImageTemplate tournamentDate="2026-12-12" sharingMode="own" ranks={ranks} highlightPlayer="Guest" />);
    expect(screen.getByTestId('spotlight')).toHaveTextContent('GuestTook part');
    expect(screen.getAllByAltText('Saturday Smashers')[0].getAttribute('src')).toMatch(/assets\/logo\.webp$/);
});

test('a bracket without placings says so', () => {
    render(<SharingImageTemplate tournamentDate="2026-12-12" sharingMode="overall" ranks={ranks.slice(0, 2)} logoUrl="data:logo" />);
    expect(screen.getByRole('region', { name: 'Plate' })).toHaveTextContent('No Plate placings');
});
