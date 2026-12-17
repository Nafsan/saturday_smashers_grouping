import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LegalDialog from './LegalDialog';

test('shows the requested notice and closes', async () => {
    const onClose = jest.fn();
    render(<LegalDialog kind="terms" onClose={onClose} />);
    expect(screen.getByRole('dialog', { name: 'Terms of Service' })).toHaveTextContent('members only');
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
});

test('renders nothing without a notice to show', () => {
    render(<LegalDialog kind={null} onClose={jest.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
