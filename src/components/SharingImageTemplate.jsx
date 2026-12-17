import React from 'react';
import { formatFullDay } from '../utils/dates';
import { RATING_TITLES } from '../utils/tournaments';
import './SharingImageTemplate.scss';

const PLACE = { 1: 'Champion', 2: 'Runner-up', 3: 'Semi-finalist', 4: 'Quarter-finalist' };

const Bracket = ({ kind, ranks, offset, highlight }) => {
    const rows = [1, 2, 3, 4].map(n => ranks.find(r => r.rating === n + offset)).filter(Boolean);
    return (
        <section className={`poster-bracket poster-bracket--${kind.toLowerCase()}`} aria-label={kind}>
            <h3 className="poster-bracket__title"><span>{kind}</span><i aria-hidden="true" /></h3>
            {rows.length === 0 && <p className="poster-bracket__none">No {kind} placings</p>}
            {rows.map(r => {
                const place = r.rating - offset;
                return (
                    <div key={r.rating} className={`poster-entry${place === 1 ? ' poster-entry--champ' : ''}`}>
                        <small>{PLACE[place]}{r.players.length > 1 ? 's' : ''}</small>
                        <div className="poster-entry__names">
                            {r.players.map(p => (
                                <span key={p} className={p === highlight ? 'highlight' : undefined}>{p}</span>
                            ))}
                        </div>
                    </div>
                );
            })}
        </section>
    );
};

/** The tournament result poster exported as a PNG (fixed 600px wide). */
const SharingImageTemplate = ({ tournamentDate, sharingMode, playerAvatar, ranks, highlightPlayer, logoUrl }) => {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const logo = logoUrl || `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}assets/logo.webp`;
    const day = formatFullDay(tournamentDate);
    const dateText = `${day.weekday} · ${day.day} ${day.month} ${day.year}`;
    const players = ranks.reduce((n, r) => n + r.players.length, 0);
    const mine = highlightPlayer ? ranks.find(r => r.players.includes(highlightPlayer)) : null;
    const spotlight = sharingMode === 'own' && highlightPlayer;

    return (
        <div className="sharing-image-container" id="sharing-image-content" role="img"
            aria-label={`Tournament results poster for ${day.weekday} ${day.day} ${day.month} ${day.year}`}>
            <div className="poster-glow" aria-hidden="true" />
            <header className="poster-head">
                <img src={logo} alt="Saturday Smashers" className="poster-logo" />
                <h2 className="poster-title">Tournament Results</h2>
                <i className="poster-rule" aria-hidden="true" />
                <p className="poster-date">{dateText} · {players} players</p>
            </header>

            {spotlight && (
                <section className="poster-spot" data-testid="spotlight">
                    <img src={playerAvatar || logo} alt={highlightPlayer} className="poster-spot__photo" />
                    <div>
                        <b className="poster-spot__name">{highlightPlayer}</b>
                        <span className="poster-spot__badge">{mine ? RATING_TITLES[mine.rating] : 'Took part'}</span>
                    </div>
                </section>
            )}

            <main className="poster-brackets">
                <Bracket kind="Cup" ranks={ranks} offset={0} highlight={highlightPlayer} />
                <Bracket kind="Plate" ranks={ranks} offset={4} highlight={highlightPlayer} />
            </main>

            <footer className="poster-foot">
                <span>#SaturdaySmashers #TableTennis</span>
                <span>saturday-smashers.vercel.app</span>
            </footer>
        </div>
    );
};

export default SharingImageTemplate;
