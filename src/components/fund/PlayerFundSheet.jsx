import React, { useEffect } from 'react';
import { Dialog, useMediaQuery } from '@mui/material';
import { X } from 'lucide-react';
import { balanceStatus, formatMoney } from '../../logic/fundBalances';
import { usePlayerFund } from '../../hooks/usePlayerFund';
import { prefetchPlayerExpenses } from '../../api/playerExpensesCache';
import PlayerFundView from './PlayerFundView';
import './PlayerFund.scss';

/**
 * One player's balance, payments and expenses in a single sheet. Switching views happens in place,
 * so nothing opens on top and the member never loses the player they were looking at.
 */
const PlayerFundSheet = ({ row, view, onViewChange, onClose }) => {
    const phone = useMediaQuery('(max-width:699px)');
    const fund = usePlayerFund(row?.player_name, row);
    // The overview shows at once from the row we already have; payments load with it (for Last paid),
    // and expenses, the slowest, start loading now in the background so the Expenses tab is ready.
    useEffect(() => { prefetchPlayerExpenses(row?.player_id); }, [row?.player_id]);
    if (!row) return null;
    const s = balanceStatus(row.current_balance);
    return (
        <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="player-sheet-title"
            className={`player-sheet${phone ? ' player-sheet--phone' : ''}`}>
            <div className="player-sheet__head">
                {phone && <span className="player-sheet__grip" aria-hidden="true" />}
                <h2 id="player-sheet-title">{row.player_name}</h2>
                <span className={`balpill balpill--${s}`}>{formatMoney(row.current_balance)}</span>
                <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button>
            </div>
            <div className="player-sheet__body">
                <PlayerFundView fund={fund} view={view} onViewChange={onViewChange} label={`${row.player_name}’s fund`} />
            </div>
        </Dialog>
    );
};

export default PlayerFundSheet;
