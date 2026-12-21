import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchFundBalances, fetchPaymentHistory } from '../api/client';
import { exactPayments, lastPaidDate, findBalance } from '../logic/playerFund';

// One player's payments rarely pass this in a year of weekly sessions; one request covers them.
const PAYMENT_PAGE = 100;

/**
 * One player's fund: their balance row and their own payments (newest first).
 * Pass `knownRow` when the caller already has the balance (the Fund page) to skip that request.
 */
export const usePlayerFund = (name, knownRow = null) => {
    const [state, setState] = useState({ status: 'loading', row: knownRow, payments: [] });
    const request = useRef(0);

    const load = useCallback(async () => {
        if (!name) return;
        const id = ++request.current;
        setState(s => ({ ...s, status: 'loading' }));
        try {
            const [rows, history] = await Promise.all([
                knownRow ? null : fetchFundBalances(),
                fetchPaymentHistory(1, PAYMENT_PAGE, name),
            ]);
            if (id !== request.current) return;
            setState({ status: 'ready', row: knownRow || findBalance(rows, name), payments: exactPayments(history.items, name) });
        } catch {
            if (id === request.current) setState(s => ({ ...s, status: 'failed' }));
        }
    }, [name, knownRow]);

    useEffect(() => { load(); }, [load]);

    return { ...state, lastPaid: lastPaidDate(state.payments), reload: load };
};
