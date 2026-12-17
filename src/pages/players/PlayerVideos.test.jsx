import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PlayerVideos from './PlayerVideos';
import { fetchYouTubeSearch } from '../../api/client';

jest.mock('../../api/client');

const videos = [
    { videoId: 'olderxxxxxx', title: 'Dipro vs Hasan', publishedTime: '1 year ago', thumbnail: 'a' },
    { videoId: 'newerxxxxxx', title: 'Dipro final highlight', publishedTime: '2 weeks ago', thumbnail: 'b' },
];

test('searches the club channel for the player and plays the newest video first', async () => {
    fetchYouTubeSearch.mockResolvedValue({ videos });
    render(<PlayerVideos name="Dipro" />);
    expect(fetchYouTubeSearch).toHaveBeenCalledWith('Dipro');
    await waitFor(() => expect(document.querySelector('iframe')).toHaveAttribute('src', expect.stringContaining('newerxxxxxx')));
    const titles = screen.getAllByText(/Dipro/, { selector: '.video-title' }).map(e => e.textContent);
    expect(titles).toEqual(['Dipro final highlight', 'Dipro vs Hasan']);
    await userEvent.click(screen.getByText('Dipro vs Hasan', { selector: '.video-title' }));
    expect(document.querySelector('iframe')).toHaveAttribute('src', expect.stringContaining('olderxxxxxx'));
});

test('says so when nothing is found or the search fails', async () => {
    fetchYouTubeSearch.mockRejectedValue(new Error('quota'));
    render(<PlayerVideos name="Temp" />);
    expect(await screen.findByText(/No recorded matches found for “Temp”/)).toBeInTheDocument();
});
