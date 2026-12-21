import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pagination } from '@mui/material';
import { fetchPlayerTournamentCosts, fetchPlayerMiscCosts } from '../../api/client';
import { loadFirstExpensesPage } from '../../api/playerExpensesCache';
import { formatMoney } from '../../logic/fundBalances';
import { formatLongDate, monthShort, dayOfMonth } from '../../utils/dates';

const EMPTY = { items: [], total: 0, page: 1, total_pages: 0 };
const money = (n) => formatMoney(Number(n) || 0, { signed: false });

/** Every cost charged to one player: their share of each tournament, plus other costs. Pages through each list on its own. */
const PlayerExpenses = ({ playerId }) => {
    const [tournaments, setTournaments] = useState(EMPTY);
    const [others, setOthers] = useState(EMPTY);
    const [status, setStatus] = useState('loading');
    const request = useRef(0);

    // The first page usually arrives from the prefetch started when the player's sheet opened.
    const loadAll = useCallback(async ({ fresh = false } = {}) => {
        const id = ++request.current;
        setStatus('loading');
        try {
            const [t, o] = await loadFirstExpensesPage(playerId, { fresh });
            if (id !== request.current) return;
            setTournaments(t);
            setOthers(o);
            setStatus('ready');
        } catch (error) {
            console.error('Error loading costs:', error);
            if (id === request.current) setStatus('failed');
        }
    }, [playerId]);
    useEffect(() => { loadAll(); }, [loadAll]);

    const page = (fetcher, set, label) => async (_, p) => {
        try { set(await fetcher(playerId, p)); } catch (error) { console.error(`Error loading ${label}:`, error); }
    };

    if (status === 'loading') return <div className="fund-panel__state" role="status">Loading expenses…</div>;
    if (status === 'failed') {
        return <div className="fund-panel__state"><b>Couldn’t load expenses</b><button type="button" className="btn sec sm" onClick={() => loadAll({ fresh: true })}>Try again</button></div>;
    }

    return (
        <div className="fund-panel__lists">
            <section aria-label="Tournament costs">
                <h3 className="section-label">Tournament costs <span>{tournaments.total}</span></h3>
                {!tournaments.items.length ? <p className="fund-panel__none">No tournament costs found.</p> : (
                    <ul className="list fund-lines">
                        {tournaments.items.map(c => (
                            <li key={c.tournament_date} className="row">
                                <span className="date-block" aria-hidden="true"><small>{monthShort(c.tournament_date)}</small><b>{dayOfMonth(c.tournament_date)}</b></span>
                                <span className="row__main">
                                    <b>{formatLongDate(c.tournament_date)}</b>
                                    <span>Venue {money(c.venue_cost)} · Balls {money(c.ball_cost)} · Extras {money(c.common_misc_cost)}</span>
                                    {c.player_specific_cost > 0 && <span className="fund-lines__own">Player-specific {money(c.player_specific_cost)}{c.description ? ` (${c.description})` : ''}</span>}
                                </span>
                                <b className="fund-lines__amt num">{money(c.total_cost)}</b>
                            </li>
                        ))}
                    </ul>
                )}
                {tournaments.total_pages > 1 && (
                    <Pagination className="fund-panel__pages" size="small" count={tournaments.total_pages} page={tournaments.page}
                        onChange={page(fetchPlayerTournamentCosts, setTournaments, 'tournament costs')} />
                )}
            </section>
            {others.items.length > 0 && (
                <section aria-label="Other costs">
                    <h3 className="section-label">Other costs <span>{others.total}</span></h3>
                    <ul className="list fund-lines">
                        {others.items.map(c => (
                            <li key={c.id} className="row">
                                <span className="row__main"><b>{c.cost_name || 'Other cost'}</b><span>{c.cost_date ? formatLongDate(c.cost_date) : 'No date'}</span></span>
                                <b className="fund-lines__amt num">{money(c.cost_amount)}</b>
                            </li>
                        ))}
                    </ul>
                    {others.total_pages > 1 && (
                        <Pagination className="fund-panel__pages" size="small" count={others.total_pages} page={others.page}
                            onChange={page(fetchPlayerMiscCosts, setOthers, 'other costs')} />
                    )}
                </section>
            )}
        </div>
    );
};

export default PlayerExpenses;
