import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Alert } from '@mui/material';
import { Clock, Hash, Users, LayoutGrid, BarChart3, ShieldCheck } from 'lucide-react';
import { updateNextTournamentDate } from '../../api/client';
import { fetchFundSettingsAsync } from '../../store/appSlice';
import { nextSession, countdownLabel } from '../../utils/nextSession';
import { formatFullDay, formatLongDate } from '../../utils/dates';
import { useToast } from '../../context/ToastContext';
import './NextSessionCard.scss';

/** The first thing members see: when the next session is, and what to do about it. */
const NextSessionCard = ({ isAdmin, onSubmitResults }) => {
    const dispatch = useDispatch();
    const history = useSelector(state => state.app.history);
    const stored = useSelector(state => state.app.fundSettings?.next_tournament_date);
    const { successNotification } = useToast();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState('');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    const next = nextSession(stored);
    const day = formatFullDay(next.iso);
    const last = history[0];
    const lastTurnout = last ? last.ranks.reduce((n, r) => n + r.players.length, 0) : 0;

    const startEditing = () => { setDraft(next.iso); setError(''); setEditing(true); };
    const save = async () => {
        setSaving(true);
        setError('');
        try {
            await updateNextTournamentDate(draft);
            await dispatch(fetchFundSettingsAsync());
            setEditing(false);
            successNotification(`Next session set to ${formatLongDate(draft)}`);
        } catch {
            setError('Couldn’t save the date. Check that you are still signed in, then try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <section className="next-card" aria-label="Next session">
            <svg className="next-card__table" viewBox="0 0 200 116" aria-hidden="true">
                <rect className="top" x="4" y="4" width="192" height="108" rx="5" strokeWidth="2" />
                <line x1="4" y1="58" x2="196" y2="58" strokeWidth="1.5" />
                <line className="net" x1="100" y1="-4" x2="100" y2="120" strokeWidth="4" strokeLinecap="round" />
                <circle cx="150" cy="34" r="6" />
            </svg>
            <span className="next-card__eyebrow"><span className="live-dot" aria-hidden="true" />Next session</span>
            <div className="next-card__when">
                <span className="next-card__dow">{day.weekday}</span>
                <span className="next-card__day">{day.day} {day.month}</span>
            </div>
            <div className="next-card__meta">
                <span className="hot"><Clock size={14} aria-hidden="true" />{countdownLabel(next.daysAway)}</span>
                <span><Hash size={14} aria-hidden="true" />Tournament {history.length + 1}</span>
                {lastTurnout > 0 && <span><Users size={14} aria-hidden="true" />{lastTurnout} played last time</span>}
            </div>
            <div className="next-card__actions">
                <Link className="btn pri" to="/fixture"><LayoutGrid size={18} aria-hidden="true" />Create fixture</Link>
                <Link className="btn sec" to="/players"><BarChart3 size={18} aria-hidden="true" />Player stats</Link>
            </div>
            {isAdmin && (
                <div className="next-card__admin">
                    <span className="next-card__admin-label"><ShieldCheck size={15} aria-hidden="true" />Admin</span>
                    <button type="button" className="link-btn" onClick={onSubmitResults}>Submit results</button>
                    <button type="button" className="link-btn" onClick={startEditing}>Change date</button>
                    <Link className="link-btn" to="/fund/admin">Admin console</Link>
                </div>
            )}

            <Dialog open={editing} onClose={() => setEditing(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Change the session date</DialogTitle>
                <DialogContent>
                    <TextField type="date" label="Next session date" value={draft} onChange={e => setDraft(e.target.value)}
                        fullWidth margin="dense" InputLabelProps={{ shrink: true }}
                        helperText="Members see this on the home page. If it passes, the coming Saturday is shown." />
                    {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditing(false)}>Cancel</Button>
                    <Button variant="contained" onClick={save} disabled={!draft || saving}>Save date</Button>
                </DialogActions>
            </Dialog>
        </section>
    );
};

export default NextSessionCard;
