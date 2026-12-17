import React, { useState } from 'react';
import { Sparkles, RefreshCw, Trophy, Activity, TrendingUp } from 'lucide-react';
import { fetchPlayerInsights } from '../../api/client';

const ICON = { strength: Trophy, form_trend: Activity, rivalry: Activity, growth: TrendingUp };

/** AI performance intelligence, generated when the member asks for it. */
const PlayerInsights = ({ playerId, name }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const generate = async () => {
        setLoading(true);
        setError('');
        try {
            setData(await fetchPlayerInsights(playerId));
        } catch {
            setError('Couldn’t generate insights. Try again in a moment.');
        } finally {
            setLoading(false);
        }
    };

    const m = data?.metrics;
    return (
        <section className="card insights" aria-label="AI performance intelligence">
            <div className="card-h">
                <h2><Sparkles size={18} aria-hidden="true" /> AI performance intelligence</h2>
                <button type="button" className="btn sec sm" onClick={generate} disabled={loading || !playerId}>
                    {loading ? <><RefreshCw size={14} className="spin" aria-hidden="true" />Analysing…</> : data ? 'Regenerate' : 'Generate insights'}
                </button>
            </div>

            {!data && !error && <p className="muted">Get an AI-powered summary of {name}’s recent performance and potential.</p>}
            {error && <p className="insights__error" role="alert">{error}</p>}

            {data && (
                <>
                    <div className="insights__chips">
                        {data.archetype && <span className="chip off">{data.archetype}</span>}
                        {data.momentum && <span className="chip fr">Momentum: {data.momentum}</span>}
                        {data.consistency && <span className="chip fr">Consistency: {data.consistency}</span>}
                    </div>
                    <p className="insights__headline">“{data.headline || data.insight}”</p>
                    {data.form_score !== undefined && (
                        <div className="insights__form">
                            <div className="card-h"><span className="muted">Form rating</span><b className="num">{data.form_score}<small>/100</small></b></div>
                            <div className="meter" role="meter" aria-label="Form rating" aria-valuemin={0} aria-valuemax={100} aria-valuenow={data.form_score}>
                                <i style={{ width: `${Math.max(2, Math.min(100, data.form_score))}%` }} />
                            </div>
                        </div>
                    )}
                    {data.performance_summary && !data.key_insights && <p className="muted">{data.performance_summary}</p>}
                    {m && (
                        <dl className="metrics">
                            <div><dt>Cup qual. rate</dt><dd>{m.cup_qual_rate || m.cup_win_rate || '–'}</dd></div>
                            <div><dt>Plate relegation</dt><dd>{m.relegation_rate || '0%'}</dd></div>
                            <div><dt>Total played</dt><dd>{m.total_tournaments}</dd></div>
                            <div className="wide"><dt>Peer competitor</dt><dd>{m.peer_competitor || m.top_rival || 'N/A'}</dd></div>
                        </dl>
                    )}
                    {data.key_insights?.length > 0 && (
                        <ul className="insights__keys">
                            {data.key_insights.map(k => {
                                const Icon = ICON[k.category] || Trophy;
                                return (
                                    <li key={k.title}>
                                        <span className="insights__icon"><Icon size={16} aria-hidden="true" /></span>
                                        <span><b>{k.title}</b><span>{k.text}</span></span>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </>
            )}
        </section>
    );
};

export default PlayerInsights;
