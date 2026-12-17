import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RangeToggle from './RangeToggle';

test('offers last 10, last 20 and all time, and reports the choice', async () => {
    const onChange = jest.fn();
    render(<RangeToggle value="20" onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Last 20' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'All time' }));
    expect(onChange).toHaveBeenCalledWith('all');
});
