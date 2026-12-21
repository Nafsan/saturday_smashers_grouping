import React, { useEffect, useState } from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, IconButton, Autocomplete, TextField, useMediaQuery } from '@mui/material';
import { X } from 'lucide-react';
import PlayerExpenses from './fund/PlayerExpenses';
import './fund/PlayerFund.scss';

/** Pick any player and see every cost charged to them. One player's own sheet uses the same list. */
const TrackExpensesModal = ({ open, onClose, players }) => {
    const [selectedPlayerId, setSelectedPlayerId] = useState('');
    const isMobile = useMediaQuery('(max-width:600px)');

    useEffect(() => { if (!open) setSelectedPlayerId(''); }, [open]);

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            PaperProps={{ sx: { width: isMobile ? '97%' : undefined, maxHeight: isMobile ? '95vh' : undefined, margin: isMobile ? '8px' : undefined } }}
        >
            <DialogTitle>
                Track Player Expenses
                <IconButton aria-label="close" onClick={onClose} sx={{ position: 'absolute', right: 8, top: 8, color: 'text.secondary' }}>
                    <X />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers className="fund-panel">
                <Autocomplete
                    options={players}
                    getOptionLabel={(option) => option.player_name || ''}
                    value={players.find(p => p.player_id === selectedPlayerId) || null}
                    onChange={(event, newValue) => setSelectedPlayerId(newValue ? newValue.player_id : '')}
                    renderInput={(params) => <TextField {...params} label="Select Player" variant="outlined" placeholder="Start typing name..." />}
                    noOptionsText="No player found"
                    clearOnEscape
                />
                {selectedPlayerId && <PlayerExpenses key={selectedPlayerId} playerId={selectedPlayerId} />}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} variant="contained">Close</Button>
            </DialogActions>
        </Dialog>
    );
};

export default TrackExpensesModal;
