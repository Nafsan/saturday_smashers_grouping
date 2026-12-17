import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography } from '@mui/material';
import { LEGAL } from '../content/clubInfo';

/** Privacy or terms notice. `kind` is 'privacy' | 'terms' | null. */
const LegalDialog = ({ kind, onClose }) => {
    const notice = LEGAL[kind];
    return (
        <Dialog open={Boolean(notice)} onClose={onClose} maxWidth="xs" fullWidth aria-labelledby="legal-title">
            {notice && (
                <>
                    <DialogTitle id="legal-title">{notice.title}</DialogTitle>
                    <DialogContent dividers><Typography>{notice.body}</Typography></DialogContent>
                    <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
                </>
            )}
        </Dialog>
    );
};

export default LegalDialog;
