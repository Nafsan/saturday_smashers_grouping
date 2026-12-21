import React, { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Search, ChevronDown } from 'lucide-react';
import RankBreakdownDialog from './RankBreakdownDialog';
import { buildRankingTable, rankMovement } from '../../logic/rankingTable';
import { latestOfficial, isOfficial } from '../../utils/tournaments';
import { formatShortDay, parseISODate } from '../../utils/dates';
import { initials } from '../../utils/playerSlug';
import './RankingsPage.scss';

const GROUPS = [
    { key: 'ranked', label: 'Ranked', list: 'Ranked players' },
    { key: 'newPlayers', label: 'New', list: 'New players' },
    { key: 'inactive', label: 'Inactive', list: 'Inactive players' },
    { key: 'guests', label: 'Guests', list: 'Guest players' },
];

const Movement = ({ value }) => {
    if (value === undefined) return null;
    if (value === 'new') return <span className="mv up">NEW</span>;
    if (value > 0) return <span className="mv up">▲{value}</span>;
    if (value < 0) return <span className="mv dn">▼{-value}</span>;
    return <span className="mv eq" aria-label="No change">–</span>;
};

const RankingsPage = () => {
    const history = useSelector(state => state.app.history);
    const players = useSelector(state => state.app.allPlayers);
    const trophies = useSelector(state => state.app.trophyLeaderboard) || [];
    const [group, setGroup] = useState('ranked');
    const [query, setQuery] = useState('');
    const [selected, setSelected] = useState(null);

    const table = useMemo(() => buildRankingTable(history, players), [history, players]);
    const moves = useMemo(() => rankMovement(history, players), [history, players]);
    const trophyCount = useMemo(() => new Map(trophies.map(t => [t.name, t.trophy_count])), [trophies]);
    const latest = latestOfficial(history);
    const officialCount = history.filter(t => isOfficial(t) && t.ranks.length).length;

    const q = query.trim().toLowerCase();
    const rows = table[group].filter(p => p.name.toLowerCase().includes(q));
    const current = GROUPS.find(g => g.key === group);
    const ranked = group === 'ranked';
    const showScores = group !== 'inactive';
    const sub = (p) => [`${p.playedCount} played`, trophyCount.get(p.name) ? `${trophyCount.get(p.name)} ${trophyCount.get(p.name) === 1 ? 'trophy' : 'trophies'}` : null].filter(Boolean).join(' · ');
    const medal = (p) => (ranked && p.rank <= 3 ? ` r${p.rank}` : '');

    return (
        <div className="page rankings-page">
            <div className="page-head">
                <div>
                    <h1>Rankings</h1>
                    {latest && <p>After {formatShortDay(latest.date)} {parseISODate(latest.date).getFullYear()} · {officialCount} official tournaments</p>}
                </div>
            </div>

            <div className="rankings-page__tools">
                <div className="seg" role="tablist" aria-label="Player groups">
                    {GROUPS.map(g => (
                        <button key={g.key} type="button" role="tab" aria-selected={group === g.key} onClick={() => setGroup(g.key)}>
                            {g.label}<span className="seg__count">{table[g.key].length}</span>
                        </button>
                    ))}
                </div>
                <label className="search-field">
                    <Search size={16} aria-hidden="true" />
                    <input type="search" aria-label="Search players" placeholder="Search players" value={query} onChange={e => setQuery(e.target.value)} />
                </label>
            </div>

            {!rows.length ? (
                <div className="card"><div className="empty">
                    {q ? <b>Nobody matches “{query}”</b> : <b>Nobody here yet</b>}
                    <span>{q ? 'Check the spelling or try another group.' : 'Players appear here after their first official tournament.'}</span>
                </div></div>
            ) : (
                <>
                    <div className="card flush rankings-page__narrow">
                        <ul className="list" aria-label={current.list}>
                            {rows.map(p => (
                                <li key={p.name}>
                                    <button type="button" className="row" onClick={() => setSelected(p)}>
                                        {ranked && <span className={`rank-pos num${medal(p)}`}>{p.rank}</span>}
                                        <span className="avatar" aria-hidden="true">{initials(p.name)}</span>
                                        <span className="row__main">
                                            <b>{p.name}</b>
                                            <span>{p.isTied && <em className="tie-tag" title={p.tieInfo}>tie</em>}{sub(p)}</span>
                                        </span>
                                        {showScores && <span className="score num">{p.average.toFixed(2)}<small>avg</small></span>}
                                        {ranked && <Movement value={moves.get(p.name)} />}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {showScores && (
                        <div className="card flush rankings-page__wide">
                            <div className="table-scroll">
                                <table className="data-table">
                                    <thead>
                                        <tr>
                                            {ranked && <th scope="col">#</th>}
                                            <th scope="col">Player</th>
                                            <th scope="col" className="r">Average</th>
                                            <th scope="col" className="r">Weighted</th>
                                            <th scope="col" className="r">Best</th>
                                            <th scope="col" className="r">Played</th>
                                            <th scope="col" className="r">Trophies</th>
                                            {ranked && <th scope="col" className="r">Move</th>}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {rows.map(p => (
                                            <tr key={p.name}>
                                                {ranked && <td><span className={`rank-pos num${medal(p)}`}>{p.rank}</span></td>}
                                                <td>
                                                    <button type="button" className="who" onClick={() => setSelected(p)}>
                                                        <span className="avatar" aria-hidden="true">{initials(p.name)}</span>{p.name}
                                                    </button>
                                                    {p.isTied && <span className="chip fr" title={p.tieInfo}>tie</span>}
                                                </td>
                                                <td className="r num strong">{p.average.toFixed(2)}</td>
                                                <td className="r num">{p.weightedAverage.toFixed(2)}</td>
                                                <td className="r num">{p.bestRating}</td>
                                                <td className="r">{p.playedCount}</td>
                                                <td className="r">{trophyCount.get(p.name) || '–'}</td>
                                                {ranked && <td className="r"><Movement value={moves.get(p.name)} /></td>}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </>
            )}

            <details className="card explain">
                <summary><span>How rankings are calculated</span><ChevronDown size={18} aria-hidden="true" /></summary>
                <p>Rankings are primarily based on your <b>Average Rating</b> from the last 5 tournaments (or fewer if played less). Ratings range from 1-8, where 1 is the best.</p>
                <p><b>Tiebreaker rules, in order:</b></p>
                <ol>
                    <li><b>Standard Average:</b> the primary ranking factor.</li>
                    <li><b>Weighted Average:</b> recent games count more (×1.0, ×0.8, ×0.6, ×0.4, ×0.2).</li>
                    <li><b>Best Performance:</b> best rating in the last 5 games.</li>
                    <li><b>Attendance:</b> number of tournaments played.</li>
                    <li><b>Alphabetical:</b> the final fallback.</li>
                </ol>
                <p className="muted">Players with one official tournament appear under New until their second. Tap any player to see their breakdown.</p>
            </details>

            <RankBreakdownDialog player={selected} history={history} onClose={() => setSelected(null)} />
        </div>
    );
};

export default RankingsPage;
