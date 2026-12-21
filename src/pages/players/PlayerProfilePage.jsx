import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { Share2, Trophy, BarChart3 } from 'lucide-react';
import PlayerInsights from './PlayerInsights';
import PlayerVideos from './PlayerVideos';
import PlayerCompare from './PlayerCompare';
import RangeToggle from './RangeToggle';
import ShareTournamentDialog from '../../components/ShareTournamentDialog';
import PlayerFundView, { PlayerFundMetrics } from '../../components/fund/PlayerFundView';
import { usePlayerFund } from '../../hooks/usePlayerFund';
import { prefetchPlayerExpenses } from '../../api/playerExpensesCache';
import { buildRankingTable } from '../../logic/rankingTable';
import { computeStatistics, ACHIEVEMENTS, cupPlateSplit, trendData } from '../../logic/playerStats';
import { findPlayerBySlug, initials } from '../../utils/playerSlug';
import { RATING_TITLES } from '../../utils/tournaments';
import { formatShortDay, formatLongDate, monthShort, dayOfMonth } from '../../utils/dates';
import './PlayerProfilePage.scss';

const TABS = [['stats', 'Stats'], ['fund', 'Fund'], ['results', 'Results'], ['videos', 'Videos'], ['compare', 'Compare']];
const ordinal = (n) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

const Donut = ({ cup, plate }) => {
    const total = cup + plate, C = 2 * Math.PI * 42, len = total ? (cup / total) * C : 0;
    return (
        <div className="donut-wrap">
            <svg viewBox="0 0 100 100" className="donut" role="img" aria-label={`Cup ${cup} of ${total}, Plate ${plate} of ${total}`}>
                <circle cx="50" cy="50" r="42" fill="none" stroke="var(--chart-d)" strokeWidth="14" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="var(--accent)" strokeWidth="14" strokeDasharray={`${len} ${C}`} transform="rotate(-90 50 50)" />
                <text x="50" y="49" textAnchor="middle" fontSize="18" fontWeight="700" fill="var(--fg)">{total}</text>
                <text x="50" y="63" textAnchor="middle" fontSize="8" fill="var(--muted)">played</text>
            </svg>
            <ul className="legend legend--stack">
                <li><i style={{ background: 'var(--accent)' }} aria-hidden="true" />Cup · {cup} ({Math.round((cup / total) * 100)}%)</li>
                <li><i style={{ background: 'var(--chart-d)' }} aria-hidden="true" />Plate · {plate} ({Math.round((plate / total) * 100)}%)</li>
            </ul>
        </div>
    );
};

const StatsTab = ({ player, stats }) => {
    const [range, setRange] = useState('10');
    if (!stats.totalTournaments) {
        return <section className="card"><div className="empty"><b>No official results yet</b><span>{player.name} gets stats after their first official tournament.</span></div></section>;
    }
    const counts = ACHIEVEMENTS.map(a => ({ ...a, count: stats[a.key] }));
    const max = Math.max(1, ...counts.map(c => c.count));
    const { cup, plate } = cupPlateSplit(stats);

    return (
        <>
            <PlayerInsights playerId={player.id} name={player.name} />

            <section className="card" aria-label="Achievement breakdown">
                <div className="card-h"><h2><Trophy size={18} aria-hidden="true" /> Achievement breakdown</h2></div>
                <div className="ach">
                    {[['Cup', 0], ['Plate', 4]].map(([label, offset]) => (
                        <div key={label}>
                            <span className="section-label">{label}</span>
                            <ul aria-label={label}>
                                {counts.slice(offset, offset + 4).map(c => (
                                    <li key={c.key}><i style={{ background: c.color }} aria-hidden="true" /><span>{c.name.replace(`${label} `, '')}</span><b className="num">{c.count}</b></li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </section>

            <div className="two-col">
                <section className="card" aria-label="Achievement distribution">
                    <div className="card-h"><h2>Achievement distribution</h2></div>
                    <ul className="bars">
                        {counts.filter(c => c.count).map(c => (
                            <li key={c.key}><span>{c.name}</span><i style={{ width: `${(c.count / max) * 100}%`, background: c.color }} aria-hidden="true" /><b className="num">{c.count}</b></li>
                        ))}
                    </ul>
                </section>
                <section className="card" aria-label="Cup vs Plate participation">
                    <div className="card-h"><h2>Cup vs Plate participation</h2></div>
                    <Donut cup={cup} plate={plate} />
                </section>
            </div>

            <section className="card" aria-label="Performance trend">
                <div className="card-h wrap"><h2><BarChart3 size={18} aria-hidden="true" /> Performance trend</h2><RangeToggle value={range} onChange={setRange} /></div>
                <div className="chart-box">
                    <ResponsiveContainer width="100%" height={260}>
                        <LineChart data={trendData(stats, range)} margin={{ top: 14, right: 12, bottom: 4, left: -16 }}>
                            <CartesianGrid strokeDasharray="3 4" stroke="var(--line)" />
                            <XAxis dataKey="date" tickFormatter={formatShortDay} stroke="var(--muted)" fontSize={11} minTickGap={24} />
                            <YAxis reversed domain={[1, 8]} ticks={[1, 4, 8]} interval={0} allowDataOverflow stroke="var(--muted)" fontSize={11} />
                            <Tooltip labelFormatter={formatShortDay} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--fg)' }} />
                            <Line type="monotone" dataKey="rating" stroke="var(--accent)" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
                <span className="muted small">Rating per tournament · 1 = Cup champion, 8 = Plate quarter-finalist</span>
            </section>
        </>
    );
};

const ResultsTab = ({ history, name }) => {
    const rows = useMemo(() => [...history].sort((a, b) => b.date.localeCompare(a.date))
        .flatMap(t => (t.ranks || []).filter(r => r.players.includes(name)).map(r => ({ date: t.date, ...r }))), [history, name]);
    if (!rows.length) return <section className="card"><div className="empty"><b>No official results yet</b></div></section>;
    return (
        <section className="card flush">
            <ul className="list" aria-label="Results">
                {rows.map(r => (
                    <li key={r.date} className="row">
                        <span className="date-block" aria-hidden="true"><small>{monthShort(r.date)}</small><b>{dayOfMonth(r.date)}</b></span>
                        <span className="row__main"><b>{RATING_TITLES[r.rating]}{r.players.length > 1 ? ' (joint)' : ''}</b><span>{formatLongDate(r.date)} · {ordinal(r.rank)} place</span></span>
                        <span className={`medal ${r.rating <= 3 ? `m${r.rating}` : 'mx'}`}>{r.rating}</span>
                    </li>
                ))}
            </ul>
        </section>
    );
};

const PlayerProfilePage = () => {
    const { slug } = useParams();
    const [params, setParams] = useSearchParams();
    const history = useSelector(state => state.app.history);
    const players = useSelector(state => state.app.allPlayers);
    const trophies = useSelector(state => state.app.trophyLeaderboard) || [];
    const [sharing, setSharing] = useState(false);

    const all = useMemo(() => players.map(p => (typeof p === 'string' ? { name: p } : p)), [players]);
    const name = findPlayerBySlug(all.map(p => p.name), slug);
    const player = all.find(p => p.name === name);
    const stats = useMemo(() => computeStatistics(history, name), [history, name]);
    const table = useMemo(() => buildRankingTable(history, players), [history, players]);
    // The fund is the club's core feature: balance and last payment sit in the header, details in the Fund tab.
    const fund = usePlayerFund(name);
    // Expenses are slow to load, so start them in the background as soon as the Fund tab is open.
    const onFundTab = params.get('tab') === 'fund';
    const fundPlayerId = fund.row?.player_id;
    useEffect(() => { if (onFundTab) prefetchPlayerExpenses(fundPlayerId); }, [onFundTab, fundPlayerId]);

    if (!player) {
        return <div className="page"><section className="card"><div className="empty"><b>Player not found</b><Link className="btn sec" to="/players">All players</Link></div></section></div>;
    }

    const tab = TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'stats';
    const rank = table.ranked.find(p => p.name === name)?.rank;
    const trophyCount = trophies.find(t => t.name === name)?.trophy_count || 0;
    const best = stats.ranks.length ? Math.min(...stats.ranks.map(r => r.rank)) : null;
    const latest = stats.ranks[0] && history.find(t => t.date === stats.ranks[0].date);
    const comparable = [...table.ranked, ...table.newPlayers].map(p => p.name);
    const showFund = (view) => setParams(view && view !== 'overview' ? { tab: 'fund', view } : { tab: 'fund' }, { replace: true });

    return (
        <div className="page profile">
            <section className="card profile__head">
                <div className="profile__id">
                    <span className={`avatar avatar--xl${player.is_guest ? ' avatar--guest' : ''}`} aria-hidden="true">{initials(name)}</span>
                    <div>
                        <h1>{name}</h1>
                        <div className="profile__chips">
                            {player.is_guest && <span className="chip fr">Guest</span>}
                            {rank && <span className="chip off">Rank #{rank}</span>}
                            {trophyCount > 0 && <span className="chip gold">{trophyCount} {trophyCount === 1 ? 'trophy' : 'trophies'}</span>}
                        </div>
                    </div>
                </div>
                <PlayerFundMetrics fund={fund} onSelect={showFund} />
                <ul className="tiles" aria-label="Career summary">
                    <li><span className="num">{stats.totalTournaments}</span>Total tournaments</li>
                    <li><span className="num gold">{stats.cupChampion}</span>Cup championships</li>
                    <li><span className="num teal">{stats.plateChampion}</span>Plate championships</li>
                    <li><span className="num">{best ? ordinal(best) : '–'}</span>Best finish</li>
                </ul>
                {latest && <button type="button" className="btn sec" onClick={() => setSharing(true)}><Share2 size={17} aria-hidden="true" />Share latest result</button>}
            </section>

            <div className="profile__body">
                <div className="seg" role="tablist" aria-label="Player sections">
                    {TABS.map(([k, l]) => (
                        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setParams(k === 'stats' ? {} : { tab: k }, { replace: true })}>{l}</button>
                    ))}
                </div>
                {tab === 'stats' && <StatsTab player={player} stats={stats} />}
                {tab === 'fund' && <section className="card" aria-label="Fund"><PlayerFundView fund={fund} view={params.get('view')} onViewChange={showFund} showMetrics={false} label={`${name}’s fund`} /></section>}
                {tab === 'results' && <ResultsTab history={history} name={name} />}
                {tab === 'videos' && <PlayerVideos name={name} />}
                {tab === 'compare' && <PlayerCompare name={name} names={comparable} history={history} />}
            </div>

            <ShareTournamentDialog open={sharing} tournament={latest} onClose={() => setSharing(false)} />
        </div>
    );
};

export default PlayerProfilePage;
