import React from 'react';
import { Link } from 'react-router-dom';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, useMediaQuery } from '@mui/material';
import { playerBreakdown } from '../../logic/rankingTable';
import { formatShortDay, parseISODate } from '../../utils/dates';
import { playerSlug } from '../../utils/playerSlug';
import './RankBreakdownDialog.scss';

const WEIGHTS = [1.0, 0.8, 0.6, 0.4, 0.2];

/** How one player's rank was worked out: last 5 ratings, average, weighted tiebreak. */
const RankBreakdownDialog = ({ player, history, onClose }) => {
    const fullScreen = useMediaQuery('(max-width:699px)');
    if (!player) return null;
    const counted = Math.min(player.playedCount, 5);
    const last5 = player.ranks.slice(0, 5);
    const sum = last5.reduce((a, b) => a + b, 0);
    const title = player.rank ? `${player.name} · rank #${player.rank}` : player.name;

    return (
        <Dialog open onClose={onClose} maxWidth="sm" fullWidth fullScreen={fullScreen} aria-labelledby="breakdown-title">
            <DialogTitle id="breakdown-title">{title}</DialogTitle>
            <DialogContent className="breakdown">
                {player.playedCount === 0 ? (
                    <p className="muted">{player.name} hasn’t played an official tournament yet.</p>
                ) : (
                    <>
                        <dl className="breakdown__stats">
                            <div><dt>Played</dt><dd className="num">{player.playedCount}</dd></div>
                            <div><dt>Counted</dt><dd className="num">{counted}</dd></div>
                            <div><dt>Average</dt><dd className="num">{player.average.toFixed(2)}</dd></div>
                            <div><dt>Weighted</dt><dd className="num">{player.weightedAverage.toFixed(2)}</dd></div>
                            <div><dt>Best</dt><dd className="num">{player.bestRating}</dd></div>
                        </dl>

                        <h3 className="section-label">Last {counted} tournaments</h3>
                        <ul className="breakdown__recent">
                            {playerBreakdown(history, player.name).slice(0, 5).map(t => {
                                const d = parseISODate(t.date);
                                return (
                                    <li key={t.date}>
                                        <span>{formatShortDay(t.date)} {d.getFullYear()}</span>
                                        <span>Rank <b>#{t.rank}</b> · rating <b>{t.rating}</b></span>
                                    </li>
                                );
                            })}
                        </ul>

                        <h3 className="section-label">Calculation</h3>
                        <p className="breakdown__formula">
                            Average = ({last5.join(' + ')}) / {counted} = {sum} / {counted} = <b>{player.average.toFixed(2)}</b>
                        </p>

                        {player.isTied && (
                            <div className="breakdown__tie">
                                <h3 className="section-label">Tiebreak</h3>
                                <p className="breakdown__formula">
                                    {last5.map((r, i) => `(${r} × ${WEIGHTS[i]})`).join(' + ')} = <b>{player.weightedAverage.toFixed(2)}</b>
                                </p>
                                <p className="muted">Best performance #{player.bestRating}. {player.tieInfo}.</p>
                            </div>
                        )}
                    </>
                )}
            </DialogContent>
            <DialogActions>
                <Button component={Link} to={`/players/${playerSlug(player.name)}`} sx={{ mr: 'auto' }}>View profile</Button>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    );
};

export default RankBreakdownDialog;
