import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, useMediaQuery } from '@mui/material';
import VideoPlayer from '../VideoPlayer';
import VideoGrid from '../VideoGrid';
import { fetchYouTubePlaylist } from '../../api/client';
import { extractPlaylistId, extractVideoId, getYouTubeThumbnail } from '../../utils/youtubeUtils';
import { formatShortDay } from '../../utils/dates';

const embedFor = (videoId) => `<iframe width="100%" height="450" src="https://www.youtube.com/embed/${videoId}" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;

const ownVideo = (t) => {
    const src = (t.embed_url || '').match(/src="([^"]+)"/);
    const id = extractVideoId(src ? src[1] : t.embed_url);
    return id ? { videoId: id, title: 'Tournament video', thumbnail: getYouTubeThumbnail(id) } : null;
};

/** Plays a tournament's playlist (latest video first) with a grid/list of the other videos. */
const TournamentVideosDialog = ({ tournament, onClose }) => {
    const fullScreen = useMediaQuery('(max-width:699px)');
    const [videos, setVideos] = useState([]);
    const [current, setCurrent] = useState(null);
    const [loading, setLoading] = useState(false);
    const [view, setView] = useState('grid');

    useEffect(() => {
        if (!tournament) return undefined;
        let live = true;
        const load = async () => {
            setLoading(true);
            let list = [];
            const listId = extractPlaylistId(tournament.playlist_url);
            if (listId) {
                try { list = (await fetchYouTubePlaylist(listId))?.videos || []; } catch { list = []; }
            }
            if (!list.length && ownVideo(tournament)) list = [ownVideo(tournament)];
            if (!live) return;
            setVideos(list);
            setCurrent(list[0]?.videoId || null);
            setLoading(false);
        };
        load();
        return () => { live = false; };
    }, [tournament]);

    if (!tournament) return null;
    return (
        <Dialog open onClose={onClose} maxWidth="md" fullWidth fullScreen={fullScreen} aria-labelledby="videos-title">
            <DialogTitle id="videos-title">Videos · {formatShortDay(tournament.date)}</DialogTitle>
            <DialogContent>
                <VideoPlayer embedUrl={current ? embedFor(current) : ''} playlistUrl={tournament.playlist_url} loading={loading} />
                {!loading && !videos.length ? (
                    <p className="empty">No videos could be loaded for this tournament. Try opening the playlist on YouTube.</p>
                ) : (
                    <VideoGrid videos={videos} viewMode={view} onViewModeChange={setView} searching={loading}
                        onVideoClick={(v) => setCurrent(v.videoId)} activeVideoId={current}
                        loadingMessage="Fetching videos from the playlist..." emptyMessage="No other videos in this playlist." />
                )}
            </DialogContent>
            <DialogActions>
                {tournament.playlist_url && (
                    <Button component="a" href={tournament.playlist_url} target="_blank" rel="noopener noreferrer" sx={{ mr: 'auto' }}>Open full playlist</Button>
                )}
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    );
};

export default TournamentVideosDialog;
