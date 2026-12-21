import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { useUrlDialog } from './useUrlDialog';

const Page = () => {
    const { params, open, update, close } = useUrlDialog();
    const { search } = useLocation();
    const navigate = useNavigate();
    return (
        <div>
            <output aria-label="address">{search || 'none'}</output>
            <button type="button" onClick={() => open({ player: 'dipro', view: null })}>Open Dipro</button>
            <button type="button" onClick={() => update({ view: 'payments' })}>Payments view</button>
            <button type="button" onClick={() => close(['player', 'view'])}>Close</button>
            <button type="button" onClick={() => navigate(-1)}>Phone back</button>
            <span>{params.get('player') ? `sheet for ${params.get('player')}` : 'no sheet'}</span>
        </div>
    );
};
const Home = () => <p>Home page</p>;

const renderAt = (entries) => render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
        <Routes><Route path="/" element={<Home />} /><Route path="/fund" element={<Page />} /></Routes>
    </MemoryRouter>,
);
const address = () => screen.getByRole('status', { name: 'address' }).textContent;

test('opening adds a history step, so the phone back gesture closes the dialog and stays on the page', async () => {
    renderAt(['/', '/fund?sort=name']);
    await userEvent.click(screen.getByRole('button', { name: 'Open Dipro' }));
    expect(address()).toBe('?sort=name&player=dipro');
    await userEvent.click(screen.getByRole('button', { name: 'Phone back' }));
    expect(screen.getByText('no sheet')).toBeInTheDocument();
    expect(address()).toBe('?sort=name');
});

test('switching views inside the dialog replaces the step, and Close goes back once', async () => {
    renderAt(['/', '/fund']);
    await userEvent.click(screen.getByRole('button', { name: 'Open Dipro' }));
    await userEvent.click(screen.getByRole('button', { name: 'Payments view' }));
    expect(address()).toBe('?player=dipro&view=payments');
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(address()).toBe('none');
    await userEvent.click(screen.getByRole('button', { name: 'Phone back' }));
    expect(screen.getByText('Home page')).toBeInTheDocument();
});

test('a dialog opened from a shared link closes in place without leaving the page', async () => {
    renderAt(['/', '/fund?player=dipro&view=payments']);
    expect(screen.getByText('sheet for dipro')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(address()).toBe('none');
    await userEvent.click(screen.getByRole('button', { name: 'Phone back' }));
    expect(screen.getByText('Home page')).toBeInTheDocument();
});
