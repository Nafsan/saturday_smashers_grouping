import React, { useEffect, useRef, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, useMediaQuery } from '@mui/material';
import { Download, Copy, Share2, ListChecks } from 'lucide-react';
import { filterBalances, sortBalances, balanceStatus, formatMoney, balancesAsText } from '../../logic/fundBalances';
import { downloadNodeImage, shareNodeImage, copyNodeImage } from '../../utils/shareImage';
import { formatLongDate, toISODate } from '../../utils/dates';
import { useToast } from '../../context/ToastContext';
import '../../components/SharingImageTemplate.scss';
import './BalanceShareDialog.scss';

const SETS = {
    negative: { button: 'Negative only', title: 'Negative balances', note: 'Please clear your balance via bKash and tell an admin.' },
    positive: { button: 'Positive only', title: 'Positive balances' },
    all: { button: 'Everyone', title: 'All player balances' },
};

/** Shares a balance list as an image card, or as text for WhatsApp. */
const BalanceShareDialog = ({ open, balances, onClose }) => {
    const fullScreen = useMediaQuery('(max-width:699px)');
    const { successNotification, errorNotification, warningNotification } = useToast();
    const [set, setSet] = useState('negative');
    const [busy, setBusy] = useState(false);
    const cardRef = useRef(null);
    // A callback ref: the dialog mounts its content after this component's effects run.
    const [previewEl, setPreviewEl] = useState(null);
    const [fit, setFit] = useState({ scale: 1, height: 'auto' });

    // The card is exported at a fixed 600px; scale the on-screen preview to fit narrow screens.
    useEffect(() => {
        const box = previewEl, card = cardRef.current;
        if (!box || !card || typeof ResizeObserver !== 'function') return undefined;
        const measure = () => {
            const scale = Math.min(1, box.clientWidth / card.offsetWidth);
            setFit({ scale, height: card.offsetHeight * scale });
        };
        const ro = new ResizeObserver(measure);
        ro.observe(box);
        ro.observe(card);
        measure();
        return () => ro.disconnect();
    }, [previewEl]);

    const rows = set === 'all'
        ? sortBalances(filterBalances(balances, 'all', ''), 'low')
        : sortBalances(filterBalances(balances, set, ''), set === 'negative' ? 'low' : 'high');
    const updated = balances.map(b => (b.last_updated || '').slice(0, 10)).sort().pop();
    const { title, note } = SETS[set];
    const fileName = `${title.replace(/\s+/g, '-')}-${toISODate(new Date())}.png`.replace('All-player-balances', 'Player-balances');
    const logo = `${import.meta.env.BASE_URL || '/'}assets/logo.webp`;

    const run = async (fn) => {
        setBusy(true);
        try { await fn(); } catch { errorNotification('Couldn’t create the image. Try again.'); } finally { setBusy(false); }
    };
    const copyText = async () => {
        try {
            await navigator.clipboard.writeText(balancesAsText(rows, title));
            successNotification('Copied as text');
        } catch {
            errorNotification('Copying is blocked on this device.');
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth fullScreen={fullScreen} aria-labelledby="balance-share-title">
            <DialogTitle id="balance-share-title">Share balances</DialogTitle>
            <DialogContent className="balance-share">
                <div className="seg" role="group" aria-label="Which balances">
                    {Object.entries(SETS).map(([key, s]) => (
                        <button key={key} type="button" aria-pressed={set === key} onClick={() => setSet(key)}>{s.button}</button>
                    ))}
                </div>
                <div className="balance-share__preview" ref={setPreviewEl} style={{ height: fit.height }}>
                    <div className="balance-share__scaler" style={{ transform: `scale(${fit.scale})` }}>
                    <div ref={cardRef} className="sharing-image-container balance-card" role="img" aria-label={`${title}, ${rows.length} players`}>
                        <div className="poster-glow" aria-hidden="true" />
                        <header className="balance-card__head">
                            <img src={logo} alt="" className="balance-card__logo" />
                            <div>
                                <span className="balance-card__eyebrow">Saturday Smashers Fund</span>
                                <h2 className="balance-card__title">{title}</h2>
                                <span className="balance-card__meta">{rows.length} players{updated ? ` · Updated ${formatLongDate(updated)}` : ''}</span>
                            </div>
                        </header>
                        {note && <p className="balance-card__note">{note}</p>}
                        <ul className="balance-card__list">
                            {rows.map(b => (
                                <li key={b.player_name}><span>{b.player_name}</span><b className={balanceStatus(b.current_balance)}>{formatMoney(b.current_balance)}</b></li>
                            ))}
                        </ul>
                        <footer className="poster-foot"><span>#SaturdaySmashers</span><span>saturday-smashers.vercel.app</span></footer>
                    </div>
                    </div>
                </div>
            </DialogContent>
            <DialogActions className="share-actions">
                <Button variant="contained" startIcon={<Download size={18} />} disabled={busy}
                    onClick={() => run(() => downloadNodeImage(cardRef.current, fileName))}>Download</Button>
                <Button variant="outlined" startIcon={<Copy size={18} />} disabled={busy}
                    onClick={() => run(async () => (await copyNodeImage(cardRef.current)
                        ? successNotification('Image copied')
                        : warningNotification('This browser can’t copy images. Use Download or Share instead.')))}>Copy image</Button>
                <Button variant="outlined" startIcon={<Share2 size={18} />} disabled={busy}
                    onClick={() => run(() => shareNodeImage(cardRef.current, fileName, { title, text: `Saturday Smashers Fund · ${title}` }))}>Share</Button>
                <Button variant="outlined" startIcon={<ListChecks size={18} />} onClick={copyText}>Copy as text</Button>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    );
};

export default BalanceShareDialog;
