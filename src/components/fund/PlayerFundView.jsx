import React from 'react';
import { balanceStatus, formatMoney } from '../../logic/fundBalances';
import { sinceLabel } from '../../logic/playerFund';
import { formatLongDate, monthShort, dayOfMonth } from '../../utils/dates';
import PlayerExpenses from './PlayerExpenses';
import './PlayerFund.scss';

export const FUND_VIEWS = [['overview', 'Overview'], ['payments', 'Payments'], ['expenses', 'Expenses']];
export const STATUS_LABEL = { negative: 'Needs to pay', positive: 'In credit', settled: 'Settled' };

const money = (n) => formatMoney(Number(n) || 0, { signed: false });

/** The two numbers members check first: current balance and when they last paid. */
export const PlayerFundMetrics = ({ fund, onSelect }) => {
    const { status, row, lastPaid } = fund;
    const loading = status === 'loading' && !row;
    const s = row ? balanceStatus(row.current_balance) : 'settled';
    const Tile = onSelect ? 'button' : 'div';
    const tileProps = (view) => (onSelect ? { type: 'button', onClick: () => onSelect(view) } : {});
    return (
        <div className="fund-metrics" aria-label="Fund at a glance" role="group" aria-busy={loading}>
            <Tile className={`fund-metric fund-metric--${row ? s : 'none'}`} {...tileProps('overview')}>
                <span className="fund-metric__label">Balance</span>
                <b className="fund-metric__value num">{loading ? '…' : row ? formatMoney(row.current_balance) : '–'}</b>
                <span className="fund-metric__sub">{loading ? 'Loading' : row ? STATUS_LABEL[s] : status === 'failed' ? 'Couldn’t load' : 'No fund record'}</span>
            </Tile>
            <Tile className="fund-metric" {...tileProps('payments')}>
                <span className="fund-metric__label">Last paid</span>
                <b className="fund-metric__value num">{status === 'loading' ? '…' : lastPaid ? formatLongDate(lastPaid) : '–'}</b>
                <span className="fund-metric__sub">{status === 'loading' ? 'Loading' : lastPaid ? sinceLabel(lastPaid) : status === 'failed' ? 'Couldn’t load' : 'No payments yet'}</span>
            </Tile>
        </div>
    );
};

const Overview = ({ row }) => (
    <dl className="kv">
        <dt>Sessions played</dt><dd>{row.days_played}</dd>
        <dt>Total paid</dt><dd>{money(row.total_paid)}</dd>
        <dt>Total cost</dt><dd>{money(row.total_cost)}</dd>
        {row.last_updated && <><dt>Balance updated</dt><dd>{formatLongDate(row.last_updated)}</dd></>}
    </dl>
);

const Payments = ({ payments }) => (
    !payments.length ? <p className="fund-panel__none">No payments recorded yet.</p> : (
        <section aria-label="Payments">
            <h3 className="section-label">Payments <span>{payments.length}</span></h3>
            <ul className="list fund-lines">
                {payments.map(p => (
                    <li key={p.id} className="row">
                        <span className="date-block" aria-hidden="true"><small>{monthShort(p.payment_date)}</small><b>{dayOfMonth(p.payment_date)}</b></span>
                        <span className="row__main"><b>{formatLongDate(p.payment_date)}</b><span>{p.notes?.trim() || 'Payment'}</span></span>
                        <b className="fund-lines__amt fund-lines__amt--in num">{formatMoney(Number(p.amount) || 0)}</b>
                    </li>
                ))}
            </ul>
        </section>
    )
);

/**
 * One player's fund, in three views: Overview, Payments and Expenses.
 * Used by the Fund page's player sheet and the player profile's Fund tab, so both always agree.
 */
const PlayerFundView = ({ fund, view, onViewChange, showMetrics = true, label = 'Fund views' }) => {
    const current = FUND_VIEWS.some(([k]) => k === view) ? view : 'overview';
    const { status, row, payments, reload } = fund;
    let body;
    if (status === 'failed') {
        body = <div className="fund-panel__state"><b>Couldn’t load this player’s fund</b><button type="button" className="btn sec sm" onClick={reload}>Try again</button></div>;
    } else if (current === 'expenses') {
        body = row ? <PlayerExpenses playerId={row.player_id} /> : status === 'loading' ? <div className="fund-panel__state" role="status">Loading expenses…</div> : <p className="fund-panel__none">No fund record for this player yet.</p>;
    } else if (status === 'loading') {
        body = <div className="fund-panel__state" role="status">Loading…</div>;
    } else if (current === 'payments') {
        body = <Payments payments={payments} />;
    } else {
        body = row ? <Overview row={row} /> : <p className="fund-panel__none">No fund record for this player yet.</p>;
    }
    return (
        <div className="fund-panel">
            <div className="seg" role="tablist" aria-label={label}>
                {FUND_VIEWS.map(([k, l]) => (
                    <button key={k} type="button" role="tab" aria-selected={current === k} onClick={() => onViewChange(k)}>{l}</button>
                ))}
            </div>
            {showMetrics && current === 'overview' && <PlayerFundMetrics fund={fund} />}
            <div className="fund-panel__body" role="tabpanel">{body}</div>
        </div>
    );
};

export default PlayerFundView;
