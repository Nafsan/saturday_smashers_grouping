import React from 'react';
import { Link } from 'react-router-dom';
import { PlaySquare } from 'lucide-react';
import { isOfficial, hasVideos, tournamentTitle, tournamentSubtitle } from '../../utils/tournaments';
import { monthShort, dayOfMonth } from '../../utils/dates';
import './TournamentRow.scss';

/** One session in a list: date block, winner or kind, video mark and Official/Friendly chip. */
const TournamentRow = ({ tournament: t, to, onToggle, expanded }) => {
    const inner = (
        <>
            <span className="date-block" aria-hidden="true"><small>{monthShort(t.date)}</small><b>{dayOfMonth(t.date)}</b></span>
            <span className="row__main"><b>{tournamentTitle(t)}</b><span>{tournamentSubtitle(t)}</span></span>
            {hasVideos(t) && <span className="video-mark" aria-label="Has videos" role="img"><PlaySquare size={13} /></span>}
            <span className={`chip ${isOfficial(t) ? 'off' : 'fr'}`}>{isOfficial(t) ? 'Official' : 'Friendly'}</span>
        </>
    );
    if (to) return <Link className="row tournament-row" to={to}>{inner}</Link>;
    return (
        <button type="button" className="row tournament-row" aria-expanded={Boolean(expanded)} onClick={() => onToggle(t)}>
            {inner}
        </button>
    );
};

export default TournamentRow;
