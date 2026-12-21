import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toPng } from 'html-to-image';
import ShareTournamentDialog from './ShareTournamentDialog';
import { renderWithProviders } from '../../tests/frontend/renderWithProviders';

jest.mock('html-to-image', () => ({ toPng: jest.fn() }));
jest.mock('react-easy-crop', () => () => null);

const tournament = {
    date: '2026-12-12', is_official: true,
    ranks: [
        { rank: 1, rating: 1, players: ['A R Fahim'] },
        { rank: 2, rating: 2, players: ['Hasan'] },
        { rank: 3, rating: 3, players: ['Sameen', 'Abdullah Fahim'] },
        { rank: 7, rating: 5, players: ['Riaz'] },
    ],
};

const open = (props = {}) => renderWithProviders(<ShareTournamentDialog open tournament={tournament} onClose={jest.fn()} {...props} />);

beforeEach(() => {
    toPng.mockResolvedValue('data:image/png;base64,AAA');
    global.fetch = jest.fn(async () => ({ blob: async () => new Blob(['x'], { type: 'image/png' }) }));
});

afterEach(() => {
    delete navigator.share;
    delete navigator.clipboard;
    delete window.ClipboardItem;
});

test('previews the overall result poster', () => {
    open();
    expect(screen.getByRole('dialog', { name: /Share Results/ })).toBeInTheDocument();
    const poster = screen.getByRole('img', { name: /Tournament results poster for Saturday 12 December 2026/ });
    expect(poster).toHaveTextContent('A R Fahim');
    expect(poster).toHaveTextContent('Riaz');
    expect(screen.queryByTestId('spotlight')).not.toBeInTheDocument();
});

test('downloads the poster as a PNG named after the tournament', async () => {
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function c() { this.dataset.saved = this.download; });
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Download Image' }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(toPng).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({ pixelRatio: 3, width: 600 }));
    expect(await screen.findByText(/Image downloaded/)).toBeInTheDocument();
});

test('copies the poster to the clipboard', async () => {
    window.ClipboardItem = jest.fn(function item(d) { this.d = d; });
    navigator.clipboard = { write: jest.fn().mockResolvedValue() };
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Copy to Clipboard' }));
    expect(await screen.findByText(/Copied to clipboard/)).toBeInTheDocument();
});

test('shares through the phone share sheet, or explains when it is unavailable', async () => {
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Social Share' }));
    expect(await screen.findByText(/Sharing not supported on this browser/)).toBeInTheDocument();
    navigator.share = jest.fn().mockResolvedValue();
    await userEvent.click(screen.getByRole('button', { name: 'Social Share' }));
    await waitFor(() => expect(navigator.share).toHaveBeenCalledWith(expect.objectContaining({ title: 'Table Tennis Tournament Results' })));
});

test('player spotlight highlights the chosen player', async () => {
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Individual Result' }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Select Player' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Hasan' }));
    expect(screen.getByTestId('spotlight')).toHaveTextContent('HasanCup Runner-up');
});

test('a failed image export is reported', async () => {
    toPng.mockRejectedValue(new Error('canvas'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    open();
    await userEvent.click(screen.getByRole('button', { name: 'Download Image' }));
    expect(await screen.findByText('Image generation failed')).toBeInTheDocument();
});

test('renders nothing without a tournament', () => {
    open({ tournament: null });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
