import React, { useEffect, useState } from 'react';
import VideoPlayer from '../../components/VideoPlayer';
import VideoGrid from '../../components/VideoGrid';
import { fetchYouTubeSearch } from '../../api/client';
import { sortVideosByAge } from '../../logic/playerStats';

const embedFor = (id) => `<iframe width="100%" height="450" src="https://www.youtube.com/embed/${id}" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;

/** The player's matches on the club YouTube channel, newest first. */
const PlayerVideos = ({ name }) => {
    const [videos, setVideos] = useState([]);
    const [current, setCurrent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState('grid');

    useEffect(() => {
        let live = true;
        setLoading(true);
        setVideos([]);
        setCurrent(null);
        fetchYouTubeSearch(name)
            .then(res => sortVideosByAge(res?.videos || []))
            .catch(() => [])
            .then(list => {
                if (!live) return;
                setVideos(list);
                setCurrent(list[0]?.videoId || null);
                setLoading(false);
            });
        return () => { live = false; };
    }, [name]);

    return (
        <section className="card player-videos" aria-label="Videos">
            <VideoPlayer embedUrl={current ? embedFor(current) : ''} loading={loading} playlistUrl={null} />
            <VideoGrid videos={videos} viewMode={view} onViewModeChange={setView} searching={loading}
                onVideoClick={v => setCurrent(v.videoId)} activeVideoId={current}
                loadingMessage={`Searching the club channel for ${name}’s matches…`}
                emptyMessage={`No recorded matches found for “${name}” on the Saturday Smashers channel.`} />
        </section>
    );
};

export default PlayerVideos;
