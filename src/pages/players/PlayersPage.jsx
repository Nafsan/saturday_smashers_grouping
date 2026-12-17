import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Search, Trophy, ChevronRight } from 'lucide-react';
import { buildRankingTable } from '../../logic/rankingTable';
import { playerSlug, initials } from '../../utils/playerSlug';
import './PlayersPage.scss';

const PlayersPage = () => {
    const history = useSelector(state => state.app.history);
    const players = useSelector(state => state.app.allPlayers);
    const trophies = useSelector(state => state.app.trophyLeaderboard) || [];
    const [query, setQuery] = useState('');

    const rows = useMemo(() => {
        const table = buildRankingTable(history, players);
        const rank = new Map(table.ranked.map(p => [p.name, p.rank]));
        const played = new Map([...table.ranked, ...table.newPlayers, ...table.inactive, ...table.guests].map(p => [p.name, p.playedCount]));
        const trophy = new Map(trophies.map(t => [t.name, t.trophy_count]));
        return players
            .map(p => (typeof p === 'string' ? { name: p } : p))
            .sort((a, b) => Number(Boolean(a.is_guest)) - Number(Boolean(b.is_guest)) || a.name.localeCompare(b.name))
            .map(p => {
                const n = played.get(p.name) || 0;
                let sub;
                if (p.is_guest) sub = 'Guest';
                else if (rank.has(p.name)) sub = `Rank #${rank.get(p.name)} · ${n} played`;
                else sub = n === 1 ? 'New · 1 played' : 'No official results';
                return { ...p, sub, trophies: trophy.get(p.name) || 0 };
            });
    }, [history, players, trophies]);

    const guests = rows.filter(p => p.is_guest).length;
    const q = query.trim().toLowerCase();
    const shown = rows.filter(p => p.name.toLowerCase().includes(q));

    return (
        <div className="page players-page">
            <div className="page-head">
                <div><h1>Players</h1><p>{rows.length - guests} members · {guests} guest{guests === 1 ? '' : 's'}</p></div>
            </div>
            <label className="search-field">
                <Search size={16} aria-hidden="true" />
                <input type="search" aria-label="Search players" placeholder="Search players" value={query} onChange={e => setQuery(e.target.value)} />
            </label>
            {shown.length ? (
                <div className="card flush">
                    <ul className="list players-page__grid" aria-label="All players">
                        {shown.map(p => (
                            <li key={p.name}>
                                <Link className="row" to={`/players/${playerSlug(p.name)}`}>
                                    <span className={`avatar${p.is_guest ? ' avatar--guest' : ''}`} aria-hidden="true">{initials(p.name)}</span>
                                    <span className="row__main"><b>{p.name}</b><span>{p.sub}</span></span>
                                    {p.trophies > 0 && <span className="chip gold"><Trophy size={12} aria-hidden="true" />{p.trophies}</span>}
                                    <ChevronRight size={16} className="row__chev" aria-hidden="true" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : (
                <div className="card"><div className="empty"><b>No player called “{query}”</b><span>Check the spelling, or ask an admin to add them.</span></div></div>
            )}
        </div>
    );
};

export default PlayersPage;
