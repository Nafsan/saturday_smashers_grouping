import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { FixturePage } from './LegacyPages';
import { renderWithProviders } from '../../tests/frontend/renderWithProviders';

jest.mock('../components/GroupDisplay', () => () => <p>Groups drawn</p>);
jest.mock('../components/TournamentFixtureModal', () => ({ open, onClose, onGenerate }) => (open ? (
    <div><button onClick={() => { onGenerate(2); onClose(); }}>Generate</button><button onClick={onClose}>Close fixture</button></div>
) : null));

const renderAt = (element, state) => renderWithProviders(
    <MemoryRouter initialEntries={['/page']}>
        <Routes><Route path="/page" element={element} /><Route path="/" element={<p>Home</p>} /></Routes>
    </MemoryRouter>,
    { state },
);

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
