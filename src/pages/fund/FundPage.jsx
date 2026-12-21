import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import { ArrowUp, ArrowDown, Equal, Copy, Receipt, Wallet, ListChecks, ChevronRight, Search, Download, Share2, Plus, ShieldCheck } from 'lucide-react';
import { fetchFundBalances } from '../../api/client';
import { useAdminActions } from '../../context/AdminActionsContext';
import { useToast } from '../../context/ToastContext';
import TournamentCostViewerModal from '../../components/TournamentCostViewerModal';
import PaymentHistoryModal from '../../components/PaymentHistoryModal';
import TrackExpensesModal from '../../components/TrackExpensesModal';
import BalanceShareDialog from './BalanceShareDialog';
import { balanceStatus, balanceCounts, filterBalances, sortBalances, groupBalances, formatMoney } from '../../logic/fundBalances';
import { formatLongDate } from '../../utils/dates';
import './FundPage.scss';

const BKASH = '01521436290';
const STATUS = {
    negative: { label: 'Negative balance', chip: 'Negative', icon: ArrowDown },
    positive: { label: 'Positive balance', chip: 'Positive', icon: ArrowUp },
    settled: { label: 'Settled at ৳0', chip: 'Settled', icon: Equal },
};
const SORTS = [['grouped', 'Negative first'], ['name', 'Name A–Z'], ['low', 'Lowest balance'], ['high', 'Highest balance'], ['days', 'Most sessions']];

const StatusIcon = ({ amount }) => {
    const s = balanceStatus(amount), Icon = STATUS[s].icon;
    return <span className={`st st--${s}`} aria-hidden="true"><Icon size={15} /></span>;
};
const Pill = ({ amount }) => <span className={`balpill balpill--${balanceStatus(amount)}`}>{formatMoney(amount)}</span>;
const sessions = (n) => `${n} session${n === 1 ? '' : 's'}`;

const FundPage = () => {
    const { isAdmin } = useAdminActions();
    const { successNotification, errorNotification } = useToast();
    const [balances, setBalances] = useState(null);
    const [failed, setFailed] = useState(false);
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState('grouped');
    const [open, setOpen] = useState(null); // 'costs' | 'payments' | 'expenses' | 'share'
    const [detail, setDetail] = useState(null);
    // Payments and expenses open for one player from their details, or for everyone from the tools.
    // A fresh key per opening gives the dialog clean state each time.
    const [view, setView] = useState({ player: null, key: 0 });
    const openView = (name, player = null) => {
        setView(v => ({ player, key: v.key + 1 }));
        setOpen(name);
    };
    const listRef = useRef(null);

    const load = useCallback(async () => {
        setFailed(false);
        try { setBalances(await fetchFundBalances()); } catch { setFailed(true); }
    }, []);
    useEffect(() => { load(); }, [load]);

    if (failed) {
        return <div className="page"><section className="card"><div className="empty"><b>Couldn’t load the fund</b><span>Check your connection, then try again.</span><button type="button" className="btn pri" onClick={load}>Try again</button></div></section></div>;
    }
    if (!balances) return <div className="page" role="status" aria-label="Loading fund"><div className="skeleton skeleton--hero" /><div className="skeleton skeleton--tall" /></div>;

    const counts = balanceCounts(balances);
    const updated = balances.map(b => (b.last_updated || '').slice(0, 10)).sort().pop();
    const rows = sortBalances(filterBalances(balances, filter, query), sort);
    const groups = sort === 'grouped' && filter !== 'guests' ? groupBalances(rows) : [{ status: null, rows }];
    const listLabel = filter === 'guests' ? 'Guest balances' : 'Player balances';

    const pickTile = (status) => {
        setFilter(f => (f === status ? 'all' : status));
        listRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    };
    const copyBkash = async () => {
        try { await navigator.clipboard.writeText(BKASH); successNotification('bKash number copied'); } catch { errorNotification(`Copy blocked. The number is ${BKASH}.`); }
    };

    return (
        <div className="page fund-page">
            <div className="page-head">
                <div><h1>Fund</h1>{updated && <p>Balances updated {formatLongDate(updated)}</p>}</div>
                {isAdmin && (
                    <div className="head-acts">
                        <Link className="btn sec" to="/fund/admin?tab=payment"><Plus size={17} aria-hidden="true" />Record payment</Link>
                        <Link className="btn pri" to="/fund/admin"><ShieldCheck size={17} aria-hidden="true" />Admin console</Link>
                    </div>
                )}
            </div>

            <section className="bal-hero" aria-label="Balance overview">
                {['positive', 'negative'].map(s => (
                    <button key={s} type="button" className={`bh bh--${s}`} aria-pressed={filter === s} onClick={() => pickTile(s)}>
                        <span className="bh__top"><StatusIcon amount={s === 'positive' ? 1 : -1} /><span className="bh__go">View ›</span></span>
                        <span className="bh__n num">{counts[s]}</span>
                        <span className="bh__l">{STATUS[s].label}</span>
                        <span className="bh__s">{s === 'positive' ? 'players in credit' : 'players who need to pay'}</span>
                    </button>
                ))}
            </section>
            <p className="muted small fund-page__note">
                {counts.all} members{counts.settled ? ` · ${counts.settled} settled at ৳0` : ''} · {counts.guests} guest{counts.guests === 1 ? '' : 's'} listed separately
            </p>

            <section className="card bkash">
                <div className="bkash__row">
                    <span className="bkash__logo" aria-hidden="true">bK</span>
                    <span className="row__main"><b>Pay with bKash</b><span className="num bkash__num">{BKASH}</span></span>
                    <button type="button" className="btn sec sm" aria-label="Copy bKash number" onClick={copyBkash}><Copy size={16} aria-hidden="true" />Copy</button>
                </div>
                <p className="muted small">Send your payment, then tell an admin so they can record it.</p>
            </section>

            <div className="tools">
                <button type="button" className="tool" onClick={() => setOpen('costs')}><span className="tool__icon"><Receipt size={20} /></span><span className="row__main"><b>Tournament costs</b><span>Venue, balls and extras per session</span></span><ChevronRight size={16} className="row__chev" /></button>
                <button type="button" className="tool" onClick={() => openView('payments')}><span className="tool__icon"><Wallet size={20} /></span><span className="row__main"><b>Payment history</b><span>Every payment recorded</span></span><ChevronRight size={16} className="row__chev" /></button>
                <button type="button" className="tool" onClick={() => openView('expenses')}><span className="tool__icon"><ListChecks size={20} /></span><span className="row__main"><b>Track expenses</b><span>Every cost charged to one player</span></span><ChevronRight size={16} className="row__chev" /></button>
            </div>

            <div className="fund-page__head" ref={listRef}>
                <h2>Player balances</h2>
                <span className="acts">
                    <button type="button" className="btn sec sm" aria-label="Download balances image" onClick={() => setOpen('share')}><Download size={16} aria-hidden="true" />Download</button>
                    <button type="button" className="btn sec sm" aria-label="Share balances" onClick={() => setOpen('share')}><Share2 size={16} aria-hidden="true" />Share</button>
                </span>
            </div>

            <div className="seg seg--stack" role="group" aria-label="Filter balances">
                {[['all', 'All', ''], ['positive', 'Positive', 'pos'], ['negative', 'Negative', 'neg'], ['guests', 'Guests', '']].map(([k, l, tone]) => (
                    <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>
                        <b className={`num ${tone}`}>{counts[k]}</b><small>{l}</small>
                    </button>
                ))}
            </div>
            <div className="fund-page__find">
                <label className="search-field">
                    <Search size={16} aria-hidden="true" />
                    <input type="search" aria-label="Search players" placeholder="Search players" value={query} onChange={e => setQuery(e.target.value)} />
                </label>
                <select className="sort-select" aria-label="Sort balances" value={sort} onChange={e => setSort(e.target.value)}>
                    {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
            </div>

            {!rows.length ? (
                <div className="card"><div className="empty"><b>No players match</b><span>Clear the search or pick another filter.</span></div></div>
            ) : (
                <>
                    <div className="fund-page__narrow">
                        {groups.map(g => (
                            <div key={g.status || 'all'} className="fund-group">
                                {g.status && <h3 className={`grp-h grp-h--${g.status}`}><i aria-hidden="true" />{STATUS[g.status].label}<span>{g.rows.length}</span></h3>}
                                <div className="card flush">
                                    <ul className="list" aria-label={g.status ? STATUS[g.status].label : listLabel}>
                                        {g.rows.map(b => (
                                            <li key={b.player_name}>
                                                <button type="button" className="row" onClick={() => setDetail(b)}>
                                                    <StatusIcon amount={b.current_balance} />
                                                    <span className="row__main"><b>{b.player_name}</b><span>{sessions(b.days_played)}</span></span>
                                                    <Pill amount={b.current_balance} />
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="card flush fund-page__wide">
                        <div className="table-scroll">
                            <table className="data-table">
                                <thead><tr><th scope="col">Player</th><th scope="col">Status</th><th scope="col" className="r">Balance</th><th scope="col" className="r">Sessions</th><th scope="col" className="r">Total paid</th><th scope="col" className="r">Total cost</th></tr></thead>
                                <tbody>
                                    {rows.map(b => {
                                        const s = balanceStatus(b.current_balance);
                                        return (
                                            <tr key={b.player_name} onClick={() => setDetail(b)}>
                                                <td><span className="who"><StatusIcon amount={b.current_balance} />{b.player_name}</span></td>
                                                <td><span className={`chip ${s === 'negative' ? 'neg' : s === 'positive' ? 'pos' : 'fr'}`}>{STATUS[s].chip}</span></td>
                                                <td className="r"><Pill amount={b.current_balance} /></td>
                                                <td className="r">{b.days_played}</td>
                                                <td className="r num">{formatMoney(b.total_paid, { signed: false })}</td>
                                                <td className="r num">{formatMoney(b.total_cost, { signed: false })}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            <Dialog open={Boolean(detail)} onClose={() => setDetail(null)} maxWidth="xs" fullWidth aria-labelledby="balance-detail-title">
                {detail && (
                    <>
                        <DialogTitle id="balance-detail-title">{detail.player_name}</DialogTitle>
                        <DialogContent className="balance-detail">
                            <div className="card-h"><span className={`chip ${balanceStatus(detail.current_balance) === 'negative' ? 'neg' : balanceStatus(detail.current_balance) === 'positive' ? 'pos' : 'fr'}`}>{STATUS[balanceStatus(detail.current_balance)].label}</span><Pill amount={detail.current_balance} /></div>
                            <dl className="kv">
                                <dt>Sessions played</dt><dd>{detail.days_played}</dd>
                                <dt>Total paid</dt><dd>{formatMoney(detail.total_paid, { signed: false })}</dd>
                                <dt>Total cost</dt><dd>{formatMoney(detail.total_cost, { signed: false })}</dd>
                                {detail.last_updated && <><dt>Last updated</dt><dd>{formatLongDate(detail.last_updated)}</dd></>}
                            </dl>
                        </DialogContent>
                        <DialogActions>
                            <Button onClick={() => { setDetail(null); openView('expenses', detail); }}>Track expenses</Button>
                            <Button onClick={() => { setDetail(null); openView('payments', detail); }}>Payments</Button>
                            <Button onClick={() => setDetail(null)}>Close</Button>
                        </DialogActions>
                    </>
                )}
            </Dialog>

            <TournamentCostViewerModal open={open === 'costs'} onClose={() => setOpen(null)} />
            <PaymentHistoryModal key={`payments-${view.key}`} open={open === 'payments'} onClose={() => setOpen(null)} initialPlayer={view.player?.player_name} />
            <TrackExpensesModal key={`expenses-${view.key}`} open={open === 'expenses'} onClose={() => setOpen(null)} players={balances} initialPlayerId={view.player?.player_id} />
            <BalanceShareDialog open={open === 'share'} balances={balances} onClose={() => setOpen(null)} />
        </div>
    );
};

export default FundPage;
