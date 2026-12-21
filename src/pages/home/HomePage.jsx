import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Share2 } from 'lucide-react';
import NextSessionCard from './NextSessionCard';
import TournamentRow from '../../components/tournaments/TournamentRow';
import ShareTournamentDialog from '../../components/ShareTournamentDialog';
import { useAdminActions } from '../../context/AdminActionsContext';
import { selectRegularPlayers, fetchHistoryAsync } from '../../store/appSlice';
import { sortByDateDesc, latestOfficial, podium, turnout } from '../../utils/tournaments';
import { formatShortDay, parseISODate } from '../../utils/dates';
import { playerSlug } from '../../utils/playerSlug';
import './HomePage.scss';

const PlayerLink = ({ name }) => <Link to={`/players/${playerSlug(name)}`}>{name}</Link>;

const LatestResult = ({ tournament }) => {
    const [sharing, setSharing] = useState(false);
    const title = `Latest result · ${formatShortDay(tournament.date)}`;
    return (
        <section className="card" aria-label={title}>
            <div className="card-h">
                <h2>{title}</h2>
                <button type="button" className="icon-btn" aria-label="Share result poster" onClick={() => setSharing(true)}><Share2 size={17} /></button>
            </div>
            <ol className="podium">
                {podium(tournament).map(r => (
                    <li key={r.rating}>
                        <span className={`medal m${r.rating}`} aria-label={`Place ${r.rating}`}>{r.rating}</span>
                        <span className="podium__names">{r.players.map((p, i) => <React.Fragment key={p}>{i > 0 && <span aria-hidden="true"> · </span>}<PlayerLink name={p} /></React.Fragment>)}</span>
                    </li>
                ))}
            </ol>
            <div className="card-h">
                <span className="muted small">{turnout(tournament)} players · official</span>
                <Link className="link-btn small" to={`/history?t=${tournament.date}`}>Full standings ›</Link>
            </div>
            <ShareTournamentDialog open={sharing} tournament={tournament} onClose={() => setSharing(false)} />
        </section>
    );
};

const HallOfFame = ({ leaders }) => (
    <section className="card" aria-label="Trophy hall of fame">
        <div className="card-h"><h2>Trophy hall of fame</h2><Link className="link-btn small" to="/rankings">Rankings ›</Link></div>
        <div className="hof">
            {leaders.slice(0, 3).map((t, i) => (
                <Link key={t.name} to={`/players/${playerSlug(t.name)}`} className={i === 0 ? 'first' : undefined}>
                    <span className="num">{t.trophy_count}</span><b>{t.name}</b><span>{t.tournaments_played} played</span>
                </Link>
            ))}
        </div>
        {leaders.length > 3 && (
            <div className="list">
                {leaders.slice(3, 7).map((t, i) => (
                    <Link key={t.name} className="row" to={`/players/${playerSlug(t.name)}`}>
                        <span className="rank-num num">{i + 4}</span>
                        <span className="row__main"><b>{t.name}</b><span>{t.tournaments_played} played</span></span>
                        <span className="num score">{t.trophy_count}</span>
                    </Link>
                ))}
            </div>
        )}
    </section>
);

const MostSessions = ({ rows }) => {
    const [showAll, setShowAll] = useState(false);
    const top = showAll ? rows : rows.slice(0, 6);
    const max = Math.max(1, ...rows.map(r => r.days_played));
    return (
        <section className="card" aria-label="Most sessions played">
            <div className="card-h">
                <h2>Most sessions played</h2>
                {rows.length > 6 && (
                    <button type="button" className="link-btn small" onClick={() => setShowAll(v => !v)}>
                        {showAll ? 'Show top 6' : `Show all ${rows.length}`}
                    </button>
                )}
            </div>
            <ul className="hbars">
                {top.map(r => (
                    <li className="hbar" key={r.player_name}>
                        <span>{r.player_name}</span>
                        <i style={{ width: `${(r.days_played / max) * 100}%` }} aria-hidden="true" />
                        <span className="num">{r.days_played}</span>
                    </li>
                ))}
            </ul>
            <span className="muted small">Counts every session in the fund records, including friendlies.</span>
        </section>
    );
};

const HomePage = () => {
    const dispatch = useDispatch();
    const status = useSelector(state => state.app.status);
    const history = useSelector(state => state.app.history);
    const members = useSelector(selectRegularPlayers);
    const leaders = useSelector(state => state.app.trophyLeaderboard) || [];
    const sessions = useSelector(state => state.app.daysPlayedData) || [];
    const { isAdmin, openResults } = useAdminActions();

    if (status === 'idle' || status === 'loading') {
        return (
            <div className="page" role="status" aria-label="Loading club data">
                <div className="skeleton skeleton--hero" /><div className="skeleton" /><div className="skeleton skeleton--tall" />
            </div>
        );
    }
    if (status === 'failed') {
        return (
            <div className="page"><section className="card"><div className="empty">
                <b>Couldn’t load the results</b><span>Check your connection, then try again.</span>
                <button type="button" className="btn pri" onClick={() => dispatch(fetchHistoryAsync())}>Try again</button>
            </div></section></div>
        );
    }

    const sorted = sortByDateDesc(history);
    const latest = latestOfficial(history);
    const recent = sorted.filter(t => t !== latest).slice(0, 4);
    const now = new Date();
    const thisMonth = history.filter(t => {
        const d = parseISODate(t.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;

    return (
        <div className="page home-page">
            <h1 className="sr-only">Saturday Smashers</h1>
            <div className="home-page__main">
                <NextSessionCard isAdmin={isAdmin} onSubmitResults={() => openResults()} />
                <ul className="stat-strip" aria-label="Club summary">
                    <li><span className="num">{history.length}</span>Tournaments</li>
                    <li><span className="num">{members.length}</span>Players</li>
                    <li><span className="num">{thisMonth}</span>This month</li>
                </ul>
                {latest ? <LatestResult tournament={latest} /> : (
                    <section className="card"><div className="empty"><b>No results yet</b><span>Results appear here after the first official tournament.</span></div></section>
                )}
                {recent.length > 0 && (
                    <section className="card" aria-label="Recent tournaments">
                        <div className="card-h"><h2>Recent tournaments</h2><Link className="link-btn small" to="/history">All {history.length} ›</Link></div>
                        <div className="list">
                            {recent.map(t => <TournamentRow key={t.id} tournament={t} to={`/history?t=${t.date}`} />)}
                        </div>
                    </section>
                )}
            </div>
            <div className="home-page__side">
                {leaders.length > 0 && <HallOfFame leaders={leaders} />}
                {sessions.length > 0 && <MostSessions rows={sessions} />}
            </div>
        </div>
    );
};

export default HomePage;
