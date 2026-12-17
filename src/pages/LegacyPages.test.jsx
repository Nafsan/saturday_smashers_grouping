import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { FixturePage, RankingsPage, PlayersPage } from './LegacyPages';
import { renderWithProviders } from '../../tests/frontend/renderWithProviders';

jest.mock('../components/GlobalRanking', () => ({ onClose }) => <div><p>Global ranking</p><button onClick={onClose}>Close ranking</button></div>);
jest.mock('../components/PlayerStatsModal', () => ({ open, onClose }) => (open ? <div><p>Player statistics</p><button onClick={onClose}>Close stats</button></div> : null));
jest.mock('../components/GroupDisplay', () => () => <p>Groups drawn</p>);
jest.mock('../components/TournamentFixtureModal', () => ({ open, onClose, onGenerate }) => (open ? (
    <div><button onClick={() => onGenerate(2)}>Generate</button><button onClick={onClose}>Close fixture</button></div>
) : null));

const renderAt = (element, state) => renderWithProviders(
    <MemoryRouter initialEntries={['/page']}>
        <Routes><Route path="/page" element={element} /><Route path="/" element={<p>Home</p>} /></Routes>
    </MemoryRouter>,
    { state },
);

test('rankings and player stats render the existing screens and return home when closed', async () => {
    renderAt(<RankingsPage />);
    await userEvent.click(screen.getByRole('button', { name: 'Close ranking' }));
    expect(screen.getByText('Home')).toBeInTheDocument();
});

test('player stats returns home when closed', async () => {
    renderAt(<PlayersPage />);
    expect(screen.getByText('Player statistics')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close stats' }));
    expect(screen.getByText('Home')).toBeInTheDocument();
});

test('fixture draws groups with the store and shows them', async () => {
    const { store } = renderAt(<FixturePage />, { selectedPlayers: ['A', 'B'], history: [] });
    await userEvent.click(screen.getByRole('button', { name: 'Generate' }));
    expect(store.getState().app.isGroupsGenerated).toBe(true);
    expect(screen.getByText('Groups drawn')).toBeInTheDocument();
});

test('closing the fixture without drawing returns home', async () => {
    renderAt(<FixturePage />);
    await userEvent.click(screen.getByRole('button', { name: 'Close fixture' }));
    expect(screen.getByText('Home')).toBeInTheDocument();
});
