import React, { useState, useEffect } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions,
    Button, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, Paper, TextField, IconButton,
    Box, Pagination, useMediaQuery
} from '@mui/material';
import { X, Search, Edit2, Trash2 } from 'lucide-react';
import { fetchPaymentHistory, updatePayment, deletePayment, fetchPlayers } from '../api/client';
import LoadingSpinner from './LoadingSpinner';
import { isAdminAuthenticated } from '../utils/cookieUtils';
import { Autocomplete } from '@mui/material';

/**
 * `initialPlayer` opens the history for one player (from their balance details). The server matches
 * names partially, so while that filter is untouched only the exact player's payments are kept.
 */
const PaymentHistoryModal = ({ open, onClose, initialPlayer }) => {
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [searchTerm, setSearchTerm] = useState(initialPlayer || '');
    const isMobile = useMediaQuery('(max-width:600px)');
    const [debouncedSearch, setDebouncedSearch] = useState(initialPlayer || '');
    const [deleting, setDeleting] = useState(false);
    const isProcessingRef = React.useRef(false);


    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setPage(1); // Reset to page 1 on new search
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        if (open) {
            loadHistory();
        }
    }, [open, page, debouncedSearch]);

    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState(null);
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [transactionToDelete, setTransactionToDelete] = useState(null);
    const [allPlayers, setAllPlayers] = useState([]);
    const isAdmin = isAdminAuthenticated();

    const loadHistory = async () => {
        setLoading(true);
        try {
            const exactPlayer = initialPlayer && debouncedSearch === initialPlayer ? initialPlayer : null;
            const data = await fetchPaymentHistory(page, exactPlayer ? 100 : 20, debouncedSearch);
            setTransactions(exactPlayer ? data.items.filter(t => t.player_name === exactPlayer) : data.items);
            setTotalPages(data.total_pages);
            
            if (isAdmin && allPlayers.length === 0) {
                const players = await fetchPlayers();
                setAllPlayers(players.map(p => p.name));
            }
        } catch (error) {
            console.error("Failed to load payment history", error);
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (transaction) => {
        setEditingTransaction({
            ...transaction,
            payment_date: transaction.payment_date.split('T')[0] // Format for date input
        });
        setEditDialogOpen(true);
    };

    const handleUpdatePayment = async () => {
        if (isProcessingRef.current) return;
        
        try {
            isProcessingRef.current = true;
            await updatePayment(editingTransaction.id, {
                player_name: editingTransaction.player_name,
                amount: parseFloat(editingTransaction.amount),
                payment_date: editingTransaction.payment_date,
                notes: editingTransaction.notes
            });
            
            setEditDialogOpen(false);
            loadHistory();
        } catch (error) {
            console.error("Failed to update payment", error);
            const errorMsg = error.response?.data?.detail || error.message || "Failed to update payment";
            alert(errorMsg);
        } finally {
            isProcessingRef.current = false;
        }
    };

    const handleDeleteClick = (transaction) => {
        setTransactionToDelete(transaction);
        setDeleteConfirmOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!transactionToDelete || deleting || isProcessingRef.current) return;
        
        try {
            isProcessingRef.current = true;
            setDeleting(true);
            await deletePayment(transactionToDelete.id);
            setDeleteConfirmOpen(false);
            setTransactionToDelete(null);
            await loadHistory();
        } catch (error) {
            console.error("Failed to delete payment", error);
            alert(error.response?.data?.detail || "Failed to delete payment");
        } finally {
            setDeleting(false);
            isProcessingRef.current = false;
        }
    };

    const formatCurrency = (amount) => `৳${parseFloat(amount).toFixed(2)}`;
    const formatDate = (dateString) => new Date(dateString).toLocaleDateString();

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: {
                    width: isMobile ? '97%' : undefined,
                    maxHeight: isMobile ? '95vh' : undefined,
                    margin: isMobile ? '8px' : undefined
                }
            }}
        >
            <DialogTitle>
                Payment History
                <IconButton
                    aria-label="close"
                    onClick={onClose}
                    sx={{ position: 'absolute', right: 8, top: 8, color: (theme) => theme.palette.grey[500] }}
                >
                    <X />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers>
                <div style={{ marginBottom: '1rem', display: 'flex', gap: '0.5rem' }}>
                    <TextField
                        size="small"
                        placeholder="Filter by player name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        fullWidth
                        InputProps={{
                            startAdornment: <Search size={20} style={{ marginRight: 8, color: 'gray' }} />
                        }}
                    />
                </div>

                {loading ? (
                    <LoadingSpinner />
                ) : (
                    <>
                        <TableContainer component={Paper} sx={{ maxHeight: 400 }}>
                            <Table stickyHeader>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Date</TableCell>
                                        <TableCell>Player</TableCell>
                                        <TableCell>Amount</TableCell>
                                        <TableCell>Notes</TableCell>
                                        {isAdmin && <TableCell align="right">Actions</TableCell>}
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {transactions.length > 0 ? (
                                        transactions.map((t) => (
                                            <TableRow key={t.id}>
                                                <TableCell>{formatDate(t.payment_date)}</TableCell>
                                                <TableCell>{t.player_name}</TableCell>
                                                <TableCell sx={{ color: '#4ade80', fontWeight: 'bold' }}>
                                                    {formatCurrency(t.amount)}
                                                </TableCell>
                                                <TableCell>{t.notes || '-'}</TableCell>
                                                {isAdmin && (
                                                    <TableCell align="right">
                                                        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                                                            <IconButton 
                                                                size="small" 
                                                                aria-label={`Edit payment for ${t.player_name}`}
                                                                onClick={() => handleEditClick(t)}
                                                                color="primary"
                                                                disabled={deleting}
                                                            >
                                                                <Edit2 size={16} />
                                                            </IconButton>
                                                            <IconButton 
                                                                size="small" 
                                                                aria-label={`Delete payment for ${t.player_name}`}
                                                                onClick={() => handleDeleteClick(t)}
                                                                color="error"
                                                                disabled={deleting}
                                                            >
                                                                <Trash2 size={16} />
                                                            </IconButton>
                                                        </Box>
                                                    </TableCell>
                                                )}
                                            </TableRow>
                                        ))
                                    ) : (
                                        <TableRow>
                                            <TableCell colSpan={4} align="center">
                                                No transactions found
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                            <Pagination
                                count={totalPages}
                                page={page}
                                onChange={(e, v) => setPage(v)}
                                color="primary"
                            />
                        </Box>
                    </>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>

            {/* Edit Dialog */}
            <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="xs" fullWidth>
                <DialogTitle>Edit Payment</DialogTitle>
                <DialogContent dividers>
                    {editingTransaction && (
                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                            <Autocomplete
                                options={allPlayers}
                                value={editingTransaction.player_name}
                                onChange={(e, v) => setEditingTransaction({...editingTransaction, player_name: v})}
                                renderInput={(params) => <TextField {...params} label="Player Name" size="small" />}
                            />
                            <TextField
                                label="Amount"
                                type="number"
                                size="small"
                                value={editingTransaction.amount}
                                onChange={(e) => setEditingTransaction({...editingTransaction, amount: e.target.value})}
                                InputProps={{ startAdornment: <Box sx={{ mr: 1 }}>৳</Box> }}
                            />
                            <TextField
                                label="Date"
                                type="date"
                                size="small"
                                value={editingTransaction.payment_date}
                                onChange={(e) => setEditingTransaction({...editingTransaction, payment_date: e.target.value})}
                                InputLabelProps={{ shrink: true }}
                            />
                            <TextField
                                label="Notes"
                                size="small"
                                multiline
                                rows={2}
                                value={editingTransaction.notes || ''}
                                onChange={(e) => setEditingTransaction({...editingTransaction, notes: e.target.value})}
                            />
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleUpdatePayment} variant="contained" color="primary">Update</Button>
                </DialogActions>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <Dialog 
                open={deleteConfirmOpen} 
                onClose={() => !deleting && setDeleteConfirmOpen(false)}
                maxWidth="xs"
                fullWidth
            >
                <DialogTitle>Confirm Delete</DialogTitle>
                <DialogContent dividers>
                    {transactionToDelete && (
                        <Box sx={{ py: 1 }}>
                            Are you sure you want to delete this payment of <strong>৳{transactionToDelete.amount}</strong> for <strong>{transactionToDelete.player_name}</strong>?
                            <Box sx={{ mt: 2, color: 'text.secondary', fontSize: '0.875rem' }}>
                                This action cannot be undone and will revert the player's balance.
                            </Box>
                        </Box>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteConfirmOpen(false)} disabled={deleting}>Cancel</Button>
                    <Button 
                        onClick={handleConfirmDelete} 
                        variant="contained" 
                        color="error" 
                        disabled={deleting}
                    >
                        {deleting ? 'Deleting...' : 'Delete'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Dialog>
    );
};

export default PaymentHistoryModal;
