import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TournamentVideosDialog from './TournamentVideosDialog';
import { fetchYouTubePlaylist } from '../../api/client';

jest.mock('../../api/client');

const playlist = { date: '2026-10-24', is_official: false, playlist_url: 'https://www.youtube.com/playlist?list=PL123', ranks: [] };
const videos = [
    { videoId: 'aaaaaaaaaaa', title: 'AR Fahim vs Nafsan', thumbnail: 't1' },
    { videoId: 'bbbbbbbbbbb', title: 'AR Fahim vs Sameen', thumbnail: 't2' },
];

test('loads the playlist, plays the latest video and switches on selection', async () => {
    fetchYouTubePlaylist.mockResolvedValue({ videos });
    const { container } = render(<TournamentVideosDialog tournament={playlist} onClose={jest.fn()} />);
    expect(screen.getByRole('dialog', { name: /Videos · Sat 24 Oct/ })).toBeInTheDocument();
    await waitFor(() => expect(fetchYouTubePlaylist).toHaveBeenCalledWith('PL123'));
    await waitFor(() => expect(container.ownerDocument.querySelector('iframe')).toHaveAttribute('src', expect.stringContaining('aaaaaaaaaaa')));
    await userEvent.click(screen.getByText('AR Fahim vs Sameen'));
    expect(container.ownerDocument.querySelector('iframe')).toHaveAttribute('src', expect.stringContaining('bbbbbbbbbbb'));
    expect(screen.getByRole('link', { name: 'Open full playlist' })).toHaveAttribute('href', playlist.playlist_url);
});

test('falls back to the tournament’s own video when the playlist cannot be read', async () => {
    fetchYouTubePlaylist.mockRejectedValue(new Error('quota'));
    const t = { ...playlist, embed_url: '<iframe src="https://www.youtube.com/embed/ccccccccccc"></iframe>' };
    render(<TournamentVideosDialog tournament={t} onClose={jest.fn()} />);
    await waitFor(() => expect(document.querySelector('iframe')).toHaveAttribute('src', expect.stringContaining('ccccccccccc')));
});

test('shows a clear message when no video can be found and closes', async () => {
    fetchYouTubePlaylist.mockResolvedValue({ videos: [] });
    const onClose = jest.fn();
    render(<TournamentVideosDialog tournament={playlist} onClose={onClose} />);
    expect(await screen.findByText(/No videos could be loaded/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
});

test('renders nothing without a tournament', () => {
    render(<TournamentVideosDialog tournament={null} onClose={jest.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
