import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

const merge = (current, changes) => {
    const next = new URLSearchParams(current);
    Object.entries(changes).forEach(([k, v]) => (v === null || v === undefined || v === '' ? next.delete(k) : next.set(k, v)));
    return next;
};

/**
 * Keeps a page's open dialog in the address (`?player=dipro&view=payments`), so:
 * - the phone's back gesture and the browser's Back close the dialog instead of leaving the page;
 * - a dialog opened from a shared link closes in place.
 */
export const useUrlDialog = () => {
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const navigate = useNavigate();
    const openedHere = Boolean(state?.urlDialog);

    const open = (changes) => setParams(prev => merge(prev, changes), { state: { urlDialog: true } });
    const update = (changes) => setParams(prev => merge(prev, changes), { replace: true, state });
    const close = (keys) => {
        if (openedHere) navigate(-1);
        else setParams(prev => merge(prev, Object.fromEntries(keys.map(k => [k, null]))), { replace: true });
    };
    return { params, open, update, close };
};
