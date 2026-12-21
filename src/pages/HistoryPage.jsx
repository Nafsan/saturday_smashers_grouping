import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Search, PlaySquare, Share2, Pencil, FileText } from 'lucide-react';
import TournamentRow from '../components/tournaments/TournamentRow';
import TournamentVideosDialog from '../components/tournaments/TournamentVideosDialog';
import ShareTournamentDialog from '../components/ShareTournamentDialog';
import { useAdminActions } from '../context/AdminActionsContext';
import { sortByDateDesc, isOfficial, hasVideos } from '../utils/tournaments';
import { monthYear, formatShortDay } from '../utils/dates';
import { playerSlug } from '../utils/playerSlug';
import './HistoryPage.scss';

const PAGE = 15;
const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

const Standings = ({ tournament: t }) => (
    <ol className="standings" aria-label={`Standings for ${formatShortDay(t.date)}`}>
        {[...t.ranks].sort((a, b) => a.rating - b.rating).map(r => (
            <li key={r.rating}>
                <span className="standings__place num">{r.players.length > 1 ? '=' : ''}{ordinal(r.rank)}</span>
                <span>{r.players.map((p, i) => <React.Fragment key={p}>{i > 0 && ' · '}<Link to={`/players/${playerSlug(p)}`}>{p}</Link></React.Fragment>)}</span>
            </li>
        ))}
    </ol>
);

const HistoryPage = () => {
    const history = useSelector(state => state.app.history);
    const { isAdmin, openResults } = useAdminActions();
    const [params] = useSearchParams();
    const linked = params.get('t');
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const [limit, setLimit] = useState(PAGE);
    const [open, setOpen] = useState(() => new Set(linked ? [linked] : []));
    const [videos, setVideos] = useState(null);
    const [sharing, setSharing] = useState(null);

    const sorted = useMemo(() => sortByDateDesc(history), [history]);
    const counts = { all: sorted.length, official: sorted.filter(isOfficial).length };
    counts.friendly = counts.all - counts.official;

    const q = query.trim().toLowerCase();
    const rows = sorted.filter(t => (filter === 'all' || (filter === 'official') === isOfficial(t))
        && (!q || t.ranks.some(r => r.players.some(p => p.toLowerCase().includes(q))) || (t.description || '').toLowerCase().includes(q)));
    const shown = rows.slice(0, Math.max(limit, linked ? rows.findIndex(t => t.date === linked) + 1 : 0));

    // A link to one tournament (Home's "Full standings", a shared link) scrolls to it. Coming back with
    // Back keeps the member's own position instead, which the app shell restores.
    const navigationType = useNavigationType();
    const { key } = useLocation();
    const jumpToLinked = linked && (navigationType !== 'POP' || key === 'default');
    useEffect(() => {
        if (!jumpToLinked) return;
        document.getElementById(`tournament-${linked}`)?.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
    }, [jumpToLinked, linked, sorted.length]);

    const toggle = (t) => setOpen(prev => { const next = new Set(prev); next.has(t.date) ? next.delete(t.date) : next.add(t.date); return next; });

    const months = [];
    shown.forEach(t => {
        const m = monthYear(t.date);
        if (!months.length || months[months.length - 1].label !== m) months.push({ label: m, items: [] });
        months[months.length - 1].items.push(t);
    });

    return (
        <div className="page history-page">
            <div className="page-head"><div><h1>Tournament history</h1><p>{sorted.length} sessions · results, posters and videos</p></div></div>

            <div className="history-page__tools">
                <label className="search-field">
                    <Search size={16} aria-hidden="true" />
                    <input type="search" aria-label="Find tournaments a player entered" placeholder="Find tournaments a player entered"
                        value={query} onChange={e => { setQuery(e.target.value); setLimit(PAGE); }} />
                </label>
                <div className="chips" role="group" aria-label="Filter sessions">
                    {[['all', 'All'], ['official', 'Official'], ['friendly', 'Friendly']].map(([k, l]) => (
                        <button key={k} type="button" className="fchip" aria-pressed={filter === k} onClick={() => { setFilter(k); setLimit(PAGE); }}>
                            {l} <span>{counts[k]}</span>
                        </button>
                    ))}
                </div>
            </div>

            {!rows.length && <div className="card"><div className="empty"><b>No tournaments match</b><span>Try another name, or switch the filter to All.</span></div></div>}

            {months.map(month => (
                <section key={month.label} className="history-page__month" aria-labelledby={`m-${month.label}`}>
                    <h2 id={`m-${month.label}`} className="section-label">{month.label}</h2>
                    <div className="card flush"><div className="list">
                        {month.items.map(t => (
                            <div key={t.id} id={`tournament-${t.date}`} className="history-item">
                                <TournamentRow tournament={t} onToggle={toggle} expanded={open.has(t.date)} />
                                {open.has(t.date) && (
                                    <div className="history-item__detail">
                                        {isOfficial(t)
                                            ? <Standings tournament={t} />
                                            : <p className="history-item__notes">{t.description?.trim() || 'Friendly session. No standings were recorded.'}</p>}
                                        <div className="history-item__acts">
                                            {hasVideos(t) && <button type="button" className="btn sec sm" onClick={() => setVideos(t)}><PlaySquare size={16} aria-hidden="true" />Watch videos</button>}
                                            {isOfficial(t) && t.ranks.length > 0 && <button type="button" className="btn sec sm" onClick={() => setSharing(t)}><Share2 size={16} aria-hidden="true" />Share result</button>}
                                            {!isOfficial(t) && <button type="button" className="btn sec sm" onClick={() => openResults(t)}><FileText size={16} aria-hidden="true" />Details</button>}
                                            {isOfficial(t) && isAdmin && <button type="button" className="btn sec sm" onClick={() => openResults(t)}><Pencil size={16} aria-hidden="true" />Edit results</button>}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div></div>
                </section>
            ))}

            {rows.length > shown.length && (
                <button type="button" className="btn sec" onClick={() => setLimit(l => l + PAGE)}>Show {Math.min(PAGE, rows.length - shown.length)} more</button>
            )}

            <TournamentVideosDialog tournament={videos} onClose={() => setVideos(null)} />
            <ShareTournamentDialog open={Boolean(sharing)} tournament={sharing} onClose={() => setSharing(null)} />
        </div>
    );
};

export default HistoryPage;
