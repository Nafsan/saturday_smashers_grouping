import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import NextSessionCard from './NextSessionCard';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';
import { updateNextTournamentDate, fetchFundSettings } from '../../api/client';

jest.mock('../../api/client');

const history = [
    { id: 't2', date: '2026-12-12', is_official: true, ranks: [{ rank: 1, rating: 1, players: ['A'] }, { rank: 2, rating: 2, players: ['B', 'C'] }] },
    { id: 't1', date: '2026-12-05', is_official: false, ranks: [] },
];

const renderCard = (props = {}) => renderWithProviders(
    <MemoryRouter><NextSessionCard isAdmin={false} onSubmitResults={jest.fn()} {...props} /></MemoryRouter>,
    { state: { history, fundSettings: { next_tournament_date: '2026-12-19' } } },
);

beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 11, 17, 10), doNotFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask'] });
});

test('shows the next session date, countdown, tournament number and last turnout', () => {
    renderCard();
    expect(screen.getByRole('region', { name: 'Next session' })).toBeInTheDocument();
    expect(screen.getByText('Saturday')).toBeInTheDocument();
    expect(screen.getByText('19 December')).toBeInTheDocument();
    expect(screen.getByText('In 2 days')).toBeInTheDocument();
    expect(screen.getByText('Tournament 3')).toBeInTheDocument();
    expect(screen.getByText('3 played last time')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create fixture/ })).toHaveAttribute('href', '/fixture');
    expect(screen.getByRole('link', { name: /Player stats/ })).toHaveAttribute('href', '/players');
    expect(screen.queryByRole('button', { name: 'Change date' })).not.toBeInTheDocument();
});

test('admins can submit results and change the session date', async () => {
    const user = userEvent.setup();
    const onSubmitResults = jest.fn();
    updateNextTournamentDate.mockResolvedValue({});
    fetchFundSettings.mockResolvedValue({ next_tournament_date: '2026-12-26' });
    renderCard({ isAdmin: true, onSubmitResults });
    await user.click(screen.getByRole('button', { name: 'Submit results' }));
    expect(onSubmitResults).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Admin console' })).toHaveAttribute('href', '/fund/admin');
    await user.click(screen.getByRole('button', { name: 'Change date' }));
    const input = screen.getByLabelText('Next session date');
    expect(input).toHaveValue('2026-12-19');
    await user.clear(input);
    await user.type(input, '2026-12-26');
    await user.click(screen.getByRole('button', { name: 'Save date' }));
    await waitFor(() => expect(updateNextTournamentDate).toHaveBeenCalledWith('2026-12-26'));
    await waitFor(() => expect(screen.getByText('26 December')).toBeInTheDocument());
    expect(await screen.findByText('Next session set to 26 Dec 2026')).toBeInTheDocument();
});

test('a failed date change keeps the dialog open with an explanation', async () => {
    const user = userEvent.setup();
    updateNextTournamentDate.mockRejectedValue(new Error('401'));
    renderCard({ isAdmin: true });
    await user.click(screen.getByRole('button', { name: 'Change date' }));
    await user.click(screen.getByRole('button', { name: 'Save date' }));
    expect(await screen.findByText(/Couldn’t save the date/)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
