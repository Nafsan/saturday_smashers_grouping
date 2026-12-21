import React from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ThemeToggle from './ThemeToggle';
import { renderWithProviders } from '../../tests/frontend/renderWithProviders';

test('cycles system, light and dark themes through the real reducer with accessible labels', async () => {
    const { store } = renderWithProviders(<ThemeToggle />, { state: { theme: 'system' } });
    await userEvent.click(screen.getByRole('button', { name: 'Theme: system. Switch to light theme' }));
    expect(store.getState().app.theme).toBe('light');
    await userEvent.click(screen.getByRole('button', { name: 'Theme: light. Switch to dark theme' }));
    expect(store.getState().app.theme).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Theme: dark. Switch to system theme' }));
    expect(store.getState().app.theme).toBe('system');
});

test('an unrecognised saved theme still shows a working control', async () => {
    const { store } = renderWithProviders(<ThemeToggle />, { state: { theme: 'sepia' } });
    await userEvent.click(screen.getByRole('button', { name: 'Theme: sepia. Switch to light theme' }));
    expect(store.getState().app.theme).toBe('light');
});
