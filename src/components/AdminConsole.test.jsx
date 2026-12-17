import React from 'react';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import AdminConsole from './AdminConsole';
import { isAdminAuthenticated } from '../utils/cookieUtils';

jest.mock('../utils/cookieUtils', () => ({ isAdminAuthenticated: jest.fn(), getAdminAuthCookie: jest.fn(() => null) }));
jest.mock('./AddTournamentCosts', () => () => <div>Costs form</div>);
jest.mock('./FundSettings', () => () => <div>Settings form</div>);
jest.mock('./RecordPayment', () => () => <div>Payment form</div>);
jest.mock('./AddPlayerMiscCost', () => () => <div>Misc form</div>);
jest.mock('./ManagePlayers', () => () => <div>Players form</div>);

const Where = () => <p data-testid="where">{useLocation().pathname + useLocation().search}</p>;
const renderAt = (path = '/fund/admin') => render(
    <MemoryRouter initialEntries={[path]}>
        <Routes>
            <Route path="/fund/admin" element={<><AdminConsole /><Where /></>} />
            <Route path="/fund" element={<p>Fund page</p>} />
        </Routes>
    </MemoryRouter>,
);

test('opens the admin console for a verified server session', () => {
    isAdminAuthenticated.mockReturnValue(true);
    renderAt();
    expect(screen.getByRole('heading', { name: 'Admin console' })).toBeInTheDocument();
    expect(screen.getByText('Players form')).toBeInTheDocument();
});

test('asks visitors to sign in with Google', () => {
    isAdminAuthenticated.mockReturnValue(false);
    renderAt();
    expect(screen.getByRole('link', { name: /sign in with google/i })).toBeInTheDocument();
});

test('switches between admin tools and keeps the tab in the address', async () => {
    isAdminAuthenticated.mockReturnValue(true);
    renderAt();
    await userEvent.click(screen.getByRole('tab', { name: /record payment/i }));
    expect(screen.getByText('Payment form')).toBeInTheDocument();
    expect(screen.getByTestId('where')).toHaveTextContent('/fund/admin?tab=payment');
    await userEvent.click(screen.getByRole('tab', { name: /player misc costs/i }));
    expect(screen.getByText('Misc form')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /tournament costs/i }));
    expect(screen.getByText('Costs form')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /settings/i }));
    expect(screen.getByText('Settings form')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /manage players/i }));
    expect(screen.getByTestId('where')).toHaveTextContent(/^\/fund\/admin$/);
});

test.each([
    ['payment', 'Payment form'],
    ['misc', 'Misc form'],
    ['costs', 'Costs form'],
    ['settings', 'Settings form'],
    ['unknown', 'Players form'],
])('a link with ?tab=%s opens that tool', (tab, text) => {
    isAdminAuthenticated.mockReturnValue(true);
    renderAt(`/fund/admin?tab=${tab}`);
    expect(screen.getByText(text)).toBeInTheDocument();
});

test('closes access when the server session changes', () => {
    isAdminAuthenticated.mockReturnValue(true);
    renderAt();
    isAdminAuthenticated.mockReturnValue(false);
    act(() => window.dispatchEvent(new Event('authStatusChanged')));
    expect(screen.getByRole('link', { name: /sign in with google/i })).toBeInTheDocument();
    expect(screen.queryByText('Players form')).not.toBeInTheDocument();
});

test('cancel returns the visitor to the fund page', async () => {
    isAdminAuthenticated.mockReturnValue(false);
    renderAt();
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByText('Fund page')).toBeInTheDocument();
});

test('signing in through the dialog opens the console', async () => {
    isAdminAuthenticated.mockReturnValue(false);
    renderAt();
    isAdminAuthenticated.mockReturnValue(true);
    act(() => window.dispatchEvent(new Event('authStatusChanged')));
    expect(screen.getByText('Players form')).toBeInTheDocument();
});
