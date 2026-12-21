import React from 'react';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import AppShell from './AppShell';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';
import { useAdminActions } from '../../context/AdminActionsContext';

jest.mock('../../context/AdminActionsContext', () => ({ useAdminActions: jest.fn() }));

const actions = (over = {}) => ({
    isAdmin: false, signOut: jest.fn().mockResolvedValue(true), openSignIn: jest.fn(),
    openAddPlayer: jest.fn(), openResults: jest.fn(), ...over,
});

const Crash = () => { throw new Error('history exploded'); };

const renderAt = (path, over) => {
    const entries = Array.isArray(path) ? path : [path];
    const a = actions(over);
    useAdminActions.mockReturnValue(a);
    const utils = renderWithProviders(
        <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
            <Routes>
                <Route element={<AppShell />}>
                    <Route path="/" element={<p>Home page</p>} />
                    <Route path="/fund" element={<p>Fund page</p>} />
                    <Route path="/fund/admin" element={<p>Admin page</p>} />
                    <Route path="/players" element={<p>Players page</p>} />
                    <Route path="/rankings" element={<p>Rankings page</p>} />
                    <Route path="/players/:slug" element={<p>Player page</p>} />
                    <Route path="/national-ranking" element={<p>National page</p>} />
                    <Route path="/more" element={<p>More page</p>} />
                    <Route path="/history" element={<Crash />} />
                </Route>
            </Routes>
        </MemoryRouter>,
        { state: { theme: 'system' } },
    );
    return { ...utils, a };
};

test('renders the page inside the shell with phone tabs, tablet rail and desktop links', () => {
    renderAt('/');
    expect(screen.getByText('Home page')).toBeInTheDocument();
    const tabs = screen.getByRole('navigation', { name: 'Main tabs' });
    expect(within(tabs).getAllByRole('link').map(l => l.textContent)).toEqual(['Home', 'Rankings', 'Players', 'Fund', 'More']);
    expect(within(tabs).getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    const desktop = screen.getByRole('navigation', { name: 'Main' });
    expect(within(desktop).getByRole('link', { name: 'National ranking' })).toHaveAttribute('href', '/national-ranking');
    expect(within(desktop).getByRole('link', { name: 'History' })).toHaveAttribute('href', '/history');
    expect(within(desktop).queryByRole('link', { name: 'Admin console' })).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Sections' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
});

test('marks the More tab for pages reached from More and shows Back on sub-pages', () => {
    renderAt('/national-ranking');
    const tabs = screen.getByRole('navigation', { name: 'Main tabs' });
    expect(within(tabs).getByRole('link', { name: 'More' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument();
});

test('Back returns to wherever the member came from', async () => {
    renderAt(['/rankings', '/players/dipro']);
    expect(screen.getByText('Player page')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Rankings page')).toBeInTheDocument();
});

test.each([
    ['/fund/admin', 'Fund page'],
    ['/players/dipro', 'Players page'],
    ['/national-ranking', 'More page'],
])('opened directly, Back on %s goes to its parent (%s)', async (path, parent) => {
    renderAt(path);
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText(parent)).toBeInTheDocument();
});

test('a member can open admin sign-in from the app bar', async () => {
    const { a } = renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(a.openSignIn).toHaveBeenCalled();
});

test('an admin gets the admin menu with every admin action', async () => {
    const { a } = renderAt('/fund', { isAdmin: true });
    expect(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Admin console' })).toHaveAttribute('href', '/fund/admin');
    await userEvent.click(screen.getByRole('button', { name: 'Admin menu' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Submit results' }));
    expect(a.openResults).toHaveBeenCalledWith();
    await userEvent.click(screen.getByRole('button', { name: 'Admin menu' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Add player' }));
    expect(a.openAddPlayer).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Admin menu' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Admin console' }));
    expect(screen.getByText('Admin page')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Admin menu' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(a.signOut).toHaveBeenCalled();
});

test('the brand shows the club logo and links home', () => {
    renderAt('/fund');
    const brand = screen.getByRole('link', { name: 'Saturday Smashers home' });
    expect(brand).toHaveAttribute('href', '/');
    expect(brand.querySelector('img')).toHaveAttribute('src', expect.stringMatching(/assets\/logo\.webp$/));
});

test('the theme control is available in the app bar', () => {
    renderAt('/');
    expect(screen.getByRole('button', { name: /^Theme: system/ })).toBeInTheDocument();
});

test('a crashing page keeps the shell, so members can still navigate away', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    renderAt(['/rankings', '/history']);
    expect(screen.getByRole('alert')).toHaveTextContent('history exploded');
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Rankings page')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    console.error.mockRestore();
});
