import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { compareData } from '../../logic/playerStats';
import { formatShortDay } from '../../utils/dates';
import RangeToggle from './RangeToggle';

const COLORS = ['var(--chart-a)', 'var(--chart-b)', 'var(--chart-c)', 'var(--chart-d)', 'var(--gold)'];
const MAX_OTHERS = 4;

/** Rank per tournament for this player and up to four others (the former home-page trend chart). */
const PlayerCompare = ({ name, names, history }) => {
    const [others, setOthers] = useState([]);
    const [range, setRange] = useState('10');
    const lines = [name, ...others];
    const data = useMemo(() => compareData(history, range), [history, range]);

    const toggle = (n) => setOthers(prev => (prev.includes(n) ? prev.filter(x => x !== n) : [...prev, n].slice(0, MAX_OTHERS)));

    return (
        <section className="card" aria-label="Compare players">
            <div className="card-h wrap"><h2>Player performance trends</h2><RangeToggle value={range} onChange={setRange} /></div>
            <p className="muted small">Compare up to 5 players, including {name}. Lower is better.</p>
            <div className="pick" role="group" aria-label="Players to compare">
                {names.filter(n => n !== name).map(n => {
                    const k = others.indexOf(n);
                    return (
                        <button key={n} type="button" aria-pressed={k >= 0} disabled={k < 0 && others.length >= MAX_OTHERS}
                            style={k >= 0 ? { background: COLORS[k + 1], borderColor: 'transparent', color: '#fff' } : undefined}
                            onClick={() => toggle(n)}>{n}</button>
                    );
                })}
            </div>
            <ul className="legend" aria-label="Lines">
                {lines.map((n, i) => <li key={n}><i style={{ background: COLORS[i] }} aria-hidden="true" />{n}</li>)}
            </ul>
            <div className="chart-box">
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -16 }}>
                        <CartesianGrid strokeDasharray="3 4" stroke="var(--line)" />
                        <XAxis dataKey="date" tickFormatter={formatShortDay} stroke="var(--muted)" fontSize={11} minTickGap={24} />
                        <YAxis reversed allowDecimals={false} stroke="var(--muted)" fontSize={11} />
                        <Tooltip labelFormatter={formatShortDay} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--fg)' }} />
                        {lines.map((n, i) => (
                            <Line key={n} type="monotone" dataKey={n} stroke={COLORS[i]} strokeWidth={2.5} connectNulls dot={{ r: 3 }} activeDot={{ r: 5 }} />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </section>
    );
};

export default PlayerCompare;
