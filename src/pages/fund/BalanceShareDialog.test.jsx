import React from 'react';
import { screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BalanceShareDialog from './BalanceShareDialog';
import { renderWithProviders } from '../../../tests/frontend/renderWithProviders';
import { downloadNodeImage, shareNodeImage, copyNodeImage } from '../../utils/shareImage';

jest.mock('../../utils/shareImage', () => ({ downloadNodeImage: jest.fn(), shareNodeImage: jest.fn(), copyNodeImage: jest.fn() }));

const balances = [
    { player_name: 'Zed', current_balance: -912.3, is_guest: false, last_updated: '2026-12-12T08:00:00' },
    { player_name: 'Cat', current_balance: -25.83, is_guest: false, last_updated: '2026-12-16T08:00:00' },
    { player_name: 'Ann', current_balance: 49.61, is_guest: false, last_updated: '2026-10-29T08:00:00' },
    { player_name: 'Gus', current_balance: -31.67, is_guest: true, last_updated: '2026-10-29T08:00:00' },
];

const open = () => renderWithProviders(<BalanceShareDialog open balances={balances} onClose={jest.fn()} />);

test('defaults to negative balances, largest first, and switches sets', async () => {
    open();
    const card = screen.getByRole('img', { name: /Negative balances/ });
    expect(within(card).getAllByRole('listitem').map(li => li.textContent)).toEqual(['Zed−৳912.30', 'Cat−৳25.83']);
    expect(card).toHaveTextContent('Updated 16 Dec 2026');
    await userEvent.click(screen.getByRole('button', { name: 'Positive only' }));
    expect(within(screen.getByRole('img', { name: /Positive balances/ })).getAllByRole('listitem')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Everyone' }));
    expect(within(screen.getByRole('img', { name: /All player balances/ })).getAllByRole('listitem')).toHaveLength(3);
});

test('downloads, shares and copies the card', async () => {
    shareNodeImage.mockResolvedValue('shared');
    copyNodeImage.mockResolvedValue(true);
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(downloadNodeImage).toHaveBeenCalledWith(expect.any(HTMLElement), expect.stringMatching(/^Negative-balances-\d{4}-\d{2}-\d{2}\.png$/));
    await userEvent.click(screen.getByRole('button', { name: 'Share' }));
    expect(shareNodeImage).toHaveBeenCalledWith(expect.any(HTMLElement), expect.any(String), expect.objectContaining({ title: 'Negative balances' }));
    await userEvent.click(screen.getByRole('button', { name: 'Copy image' }));
    expect(await screen.findByText('Image copied')).toBeInTheDocument();
});

test('explains when copying images is not supported and copies text instead', async () => {
    copyNodeImage.mockResolvedValue(false);
    const writeText = jest.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Copy image' }));
    expect(await screen.findByText(/can’t copy images/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Copy as text' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('Saturday Smashers Fund · Negative balances\nZed: −৳912.30\nCat: −৳25.83'));
    delete navigator.clipboard;
});

test('a failed export shows an error', async () => {
    downloadNodeImage.mockRejectedValue(new Error('canvas'));
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(await screen.findByText('Couldn’t create the image. Try again.')).toBeInTheDocument();
});

test('scales the 600px card down to fit a phone-width preview', () => {
    const observed = [];
    global.ResizeObserver = class { constructor(cb) { this.cb = cb; } observe(el) { observed.push(el); } disconnect() {} };
    const width = jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
    const offW = jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(600);
    const offH = jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(800);
    const { unmount } = open();
    const scaler = document.querySelector('.balance-share__scaler');
    expect(scaler.style.transform).toBe('scale(0.5)');
    expect(scaler.parentElement.style.height).toBe('400px');
    expect(observed).toHaveLength(2);
    unmount();
    [width, offW, offH].forEach(s => s.mockRestore());
    delete global.ResizeObserver;
});
