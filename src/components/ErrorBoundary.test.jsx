import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorBoundary from './ErrorBoundary';

const Boom = ({ fail }) => {
    if (fail.current) throw new Error('kaboom');
    return <p>Page content</p>;
};

beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => console.error.mockRestore());

test('renders the page normally when nothing goes wrong', () => {
    render(<ErrorBoundary><Boom fail={{ current: false }} /></ErrorBoundary>);
    expect(screen.getByText('Page content')).toBeInTheDocument();
});

test('a crashing page shows a recovery card instead of a blank screen, and Try again re-renders it', async () => {
    const fail = { current: true };
    render(<ErrorBoundary><Boom fail={fail} /></ErrorBoundary>);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Something went wrong on this page');
    expect(alert).toHaveTextContent('kaboom');
    fail.current = false;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Page content')).toBeInTheDocument();
});

test('Reload refreshes the app', async () => {
    const reload = jest.fn();
    render(<ErrorBoundary onReload={reload}><Boom fail={{ current: true }} /></ErrorBoundary>);
    await userEvent.click(screen.getByRole('button', { name: 'Reload app' }));
    expect(reload).toHaveBeenCalled();
});

test('moving to another page clears the error', () => {
    const fail = { current: true };
    const { rerender } = render(<ErrorBoundary resetKey="/history"><Boom fail={fail} /></ErrorBoundary>);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fail.current = false;
    rerender(<ErrorBoundary resetKey="/rankings"><Boom fail={fail} /></ErrorBoundary>);
    expect(screen.getByText('Page content')).toBeInTheDocument();
});
