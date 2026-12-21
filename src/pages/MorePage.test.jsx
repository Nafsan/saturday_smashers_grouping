import React from 'react';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MorePage from './MorePage';
import { renderWithProviders } from '../../tests/frontend/renderWithProviders';
import { useAdminActions } from '../context/AdminActionsContext';

jest.mock('../context/AdminActionsContext', () => ({ useAdminActions: jest.fn() }));

const setup = (over = {}) => {
    const a = { isAdmin: false, signOut: jest.fn(), openSignIn: jest.fn(), openAddPlayer: jest.fn(), openResults: jest.fn(), ...over };
    useAdminActions.mockReturnValue(a);
    const utils = renderWithProviders(<MemoryRouter><MorePage /></MemoryRouter>, { state: { theme: 'system' } });
    return { ...utils, a };
};

test('links to every section that is not a main tab', () => {
    setup();
    expect(screen.getByRole('link', { name: /National ranking/ })).toHaveAttribute('href', '/national-ranking');
    expect(screen.getByRole('link', { name: /Tournament history/ })).toHaveAttribute('href', '/history');
    expect(screen.getByRole('link', { name: /Create fixture/ })).toHaveAttribute('href', '/fixture');
});

test('members see admin sign-in', async () => {
    const { a } = setup();
    await userEvent.click(screen.getByRole('button', { name: /Admin sign-in/ }));
    expect(a.openSignIn).toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: /Admin console/ })).not.toBeInTheDocument();
});

test('admins get every admin action', async () => {
    const { a } = setup({ isAdmin: true });
    expect(screen.getByRole('link', { name: /Admin console/ })).toHaveAttribute('href', '/fund/admin');
    await userEvent.click(screen.getByRole('button', { name: /Submit results/ }));
    expect(a.openResults).toHaveBeenCalledWith();
    await userEvent.click(screen.getByRole('button', { name: /Add player/ }));
    expect(a.openAddPlayer).toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: /Sign out/ }));
    expect(a.signOut).toHaveBeenCalled();
});

test('appearance switches the theme preference', async () => {
    const { store } = setup();
    const group = screen.getByRole('group', { name: 'Theme' });
    expect(within(group).getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(within(group).getByRole('button', { name: 'Dark' }));
    expect(store.getState().app.theme).toBe('dark');
    expect(within(group).getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
});

test('about shows contact links and the legal notices', async () => {
    setup();
    expect(screen.getByRole('link', { name: /YouTube channel/ })).toHaveAttribute('href', 'https://www.youtube.com/@saturday_smashers');
    expect(screen.getByRole('link', { name: /iamnafsan@gmail.com/ })).toHaveAttribute('href', 'mailto:iamnafsan@gmail.com');
    expect(screen.getByRole('link', { name: /01521436290/ })).toHaveAttribute('href', 'tel:01521436290');
    expect(screen.getByRole('link', { name: /Facebook/ })).toHaveAttribute('href', expect.stringContaining('facebook.com'));
    expect(screen.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', expect.stringContaining('linkedin.com'));
    expect(screen.getByRole('link', { name: /Source code/ })).toHaveAttribute('href', expect.stringContaining('github.com'));
    await userEvent.click(screen.getByRole('button', { name: /Privacy/ }));
    expect(screen.getByRole('dialog', { name: 'Privacy Policy' })).toBeInTheDocument();
});

test('the terms notice opens and closes', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: /Terms/ }));
    expect(screen.getByRole('dialog', { name: 'Terms of Service' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
