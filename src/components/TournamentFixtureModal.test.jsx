import React from 'react';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TournamentFixtureModal from './TournamentFixtureModal';
import { renderWithProviders } from '../../tests/frontend/renderWithProviders';

const official = (date, names) => ({ id: date, date, is_official: true, ranks: names.map((n, i) => ({ rank: i + 1, rating: i + 1, players: [n] })) });
const regulars = ['Ann', 'Bob', 'Cat', 'Dan'];
const state = {
    allPlayers: [...regulars, 'Newbie'].map((name, i) => ({ id: i + 1, name, is_guest: false })),
    history: [official('2026-12-12', regulars), official('2026-12-05', [...regulars].reverse())],
    selectedPlayers: [],
};

const open = (props = {}) => {
    const handlers = { onClose: jest.fn(), onGenerate: jest.fn(), ...props };
    const utils = renderWithProviders(<TournamentFixtureModal open {...handlers} />, { state });
    return { ...utils, ...handlers };
};

test('pasting a numbered list selects the players it recognises and lists the rest', async () => {
    const { store } = open();
    await userEvent.click(screen.getByRole('button', { name: /Paste Player List/ }));
    await userEvent.type(screen.getByPlaceholderText(/Paste list example/), '1. Ann{enter}2. bob{enter}- Cat{enter}4. Rakib');
    await userEvent.click(screen.getByRole('button', { name: 'Process List' }));
    expect(store.getState().app.selectedPlayers).toEqual(['Ann', 'Bob', 'Cat']);
    expect(screen.getByText('Successfully selected 3 new players.')).toBeInTheDocument();
    expect(screen.getByText('1 names not found:')).toBeInTheDocument();
    expect(screen.getByText('Rakib')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText('Rakib')).not.toBeInTheDocument();
});

test('generating with rated players draws immediately and closes', async () => {
    const { onGenerate, onClose } = open();
    await userEvent.click(screen.getByRole('button', { name: /Paste Player List/ }));
    await userEvent.type(screen.getByPlaceholderText(/Paste list example/), 'Ann{enter}Bob{enter}Cat{enter}Dan');
    await userEvent.click(screen.getByRole('button', { name: 'Process List' }));
    await userEvent.click(screen.getByRole('button', { name: 'Generate Groups (4 players)' }));
    expect(onGenerate).toHaveBeenCalledWith(2);
    expect(onClose).toHaveBeenCalled();
});

test('a player with no history must be given an initial rating first', async () => {
    const { onGenerate } = open();
    await userEvent.click(screen.getByRole('button', { name: /Paste Player List/ }));
    await userEvent.type(screen.getByPlaceholderText(/Paste list example/), 'Ann{enter}Newbie');
    await userEvent.click(screen.getByRole('button', { name: 'Process List' }));
    await userEvent.click(screen.getByRole('button', { name: 'Generate Groups (2 players)' }));
    const dialog = await screen.findByRole('dialog', { name: /Initial Ratings/ });
    expect(onGenerate).not.toHaveBeenCalled();
    await userEvent.type(within(dialog).getByRole('spinbutton'), '3');
    await userEvent.click(within(dialog).getByRole('button', { name: /Confirm & Generate/ }));
    await waitFor(() => expect(onGenerate).toHaveBeenCalledWith(2));
});

test('cancel closes without drawing', async () => {
    const { onClose, onGenerate } = open();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
    expect(onGenerate).not.toHaveBeenCalled();
});

test('search narrows the player list and selection is counted', async () => {
    open();
    await userEvent.type(screen.getByPlaceholderText('Search players...'), 'an');
    // "an" matches Ann and Dan.
    expect(screen.getByRole('dialog')).toHaveTextContent('Selected: 0 / 2 players');
    expect(screen.queryByText('Bob')).not.toBeInTheDocument();
});
