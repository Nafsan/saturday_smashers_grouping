import React from 'react';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { useScrollRestoration } from './useScrollRestoration';

const Shell = ({ children }) => { useScrollRestoration(); return children; };
const Back = () => { const navigate = useNavigate(); return <button type="button" onClick={() => navigate(-1)}>Back</button>; };
const Page = ({ name }) => (
    <div>
        <h1>{name}</h1>
        <Link to="/players/dipro">Dipro</Link>
        <Link to="/players/dipro?tab=videos">Videos tab</Link>
        <Back />
    </div>
);

const renderAt = (path = '/rankings') => render(
    <MemoryRouter initialEntries={[path]}>
        <Shell>
            <Routes>
                <Route path="/rankings" element={<Page name="Rankings" />} />
                <Route path="/players/:slug" element={<Page name="Profile" />} />
            </Routes>
        </Shell>
    </MemoryRouter>,
);

const scrollPageTo = (y) => act(() => {
    window.scrollY = y;
    window.dispatchEvent(new Event('scroll'));
});

beforeEach(() => {
    window.scrollY = 0;
    window.scrollTo = jest.fn((x, y) => { window.scrollY = y; });
    window.requestAnimationFrame = (cb) => setTimeout(cb, 0);
});

test('opening another page starts at the top', async () => {
    renderAt();
    scrollPageTo(1200);
    window.scrollTo.mockClear();
    await userEvent.click(screen.getByRole('link', { name: 'Dipro' }));
    expect(screen.getByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
});

test('switching a tab on the same page leaves the scroll alone', async () => {
    renderAt('/players/dipro');
    scrollPageTo(400);
    window.scrollTo.mockClear();
    await userEvent.click(screen.getByRole('link', { name: 'Videos tab' }));
    expect(window.scrollTo).not.toHaveBeenCalled();
});

test('going back returns to where the member was on the previous page', async () => {
    renderAt();
    scrollPageTo(1500);
    await userEvent.click(screen.getByRole('link', { name: 'Dipro' }));
    scrollPageTo(300);
    window.scrollTo.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Rankings' })).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenLastCalledWith(0, 1500);
});

test('takes over scroll restoration from the browser so the two do not fight', () => {
    window.history.scrollRestoration = 'auto';
    renderAt();
    expect(window.history.scrollRestoration).toBe('manual');
});
