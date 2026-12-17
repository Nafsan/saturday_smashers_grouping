import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminActionsProvider, useAdminActions } from './AdminActionsContext';
import { isAdminAuthenticated, logoutAdmin } from '../utils/cookieUtils';

jest.mock('../utils/cookieUtils', () => ({
    isAdminAuthenticated: jest.fn(),
    refreshAdminSession: jest.fn().mockResolvedValue(false),
    logoutAdmin: jest.fn().mockResolvedValue(),
}));
jest.mock('../components/LoginDialog', () => ({ open, onClose }) => (open ? <div role="dialog" aria-label="Sign in"><button onClick={onClose}>Close sign in</button></div> : null));
jest.mock('../components/AddPlayer', () => ({ open, onClose }) => (open ? <div role="dialog" aria-label="Add player"><button onClick={onClose}>Close add player</button></div> : null));
jest.mock('../components/RankSubmission', () => ({ open, onClose, initialData }) => (open ? <div role="dialog" aria-label="Results">{initialData ? `Editing ${initialData.date}` : 'New results'}<button onClick={onClose}>Close results</button></div> : null));
jest.mock('../components/UnofficialTournamentDialog', () => ({ open, onClose, tournament }) => (open ? <div role="dialog" aria-label="Friendly">{`Friendly ${tournament.date}`}<button onClick={onClose}>Close friendly</button></div> : null));

const Probe = () => {
    const a = useAdminActions();
    return (
        <div>
            <span>{a.isAdmin ? 'admin' : 'member'}</span>
            <button onClick={a.openSignIn}>Sign in</button>
            <button onClick={() => a.openResults()}>Submit</button>
            <button onClick={() => a.openResults({ date: '2026-12-12', is_official: true })}>Edit official</button>
            <button onClick={() => a.openResults({ date: '2026-12-05', is_official: false })}>Edit friendly</button>
            <button onClick={a.openAddPlayer}>Add</button>
            <button onClick={a.signOut}>Sign out</button>
        </div>
    );
};

const renderProbe = () => render(<AdminActionsProvider><Probe /></AdminActionsProvider>);

test('opens and closes the sign-in and add-player dialogs', async () => {
    isAdminAuthenticated.mockReturnValue(false);
    renderProbe();
    expect(screen.getByText('member')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close sign in' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('dialog', { name: 'Add player' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close add player' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('routes new results, official edits and friendly edits to the right dialog', async () => {
    isAdminAuthenticated.mockReturnValue(true);
    renderProbe();
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('dialog', { name: 'Results' })).toHaveTextContent('New results');
    await userEvent.click(screen.getByRole('button', { name: 'Close results' }));
    await userEvent.click(screen.getByRole('button', { name: 'Edit official' }));
    expect(screen.getByRole('dialog', { name: 'Results' })).toHaveTextContent('Editing 2026-12-12');
    await userEvent.click(screen.getByRole('button', { name: 'Close results' }));
    await userEvent.click(screen.getByRole('button', { name: 'Edit friendly' }));
    expect(screen.getByRole('dialog', { name: 'Friendly' })).toHaveTextContent('Friendly 2026-12-05');
    await userEvent.click(screen.getByRole('button', { name: 'Close friendly' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('sign out ends the session', async () => {
    isAdminAuthenticated.mockReturnValue(true);
    logoutAdmin.mockImplementation(async () => { isAdminAuthenticated.mockReturnValue(false); });
    renderProbe();
    expect(screen.getByText('admin')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(screen.getByText('member')).toBeInTheDocument());
});

test('useAdminActions outside the provider explains the mistake', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow('useAdminActions must be used inside AdminActionsProvider');
    spy.mockRestore();
});
