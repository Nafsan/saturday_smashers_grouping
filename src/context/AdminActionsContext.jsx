import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useAdminSession } from '../hooks/useAdminSession';
import LoginDialog from '../components/LoginDialog';
import AddPlayer from '../components/AddPlayer';
import RankSubmission from '../components/RankSubmission';
import UnofficialTournamentDialog from '../components/UnofficialTournamentDialog';

const AdminActionsContext = createContext(null);

/**
 * Owns the admin dialogs (sign in, submit/edit results, add player) so any screen,
 * the app bar, the home card or the More page, can open them.
 */
export const AdminActionsProvider = ({ children }) => {
    const { isAdmin, signOut } = useAdminSession();
    const [dialog, setDialog] = useState(null); // 'signin' | 'results' | 'player'
    const [tournament, setTournament] = useState(null);

    const close = useCallback(() => { setDialog(null); setTournament(null); }, []);
    const openSignIn = useCallback(() => setDialog('signin'), []);
    const openAddPlayer = useCallback(() => setDialog('player'), []);
    const openResults = useCallback((t = null) => { setTournament(t); setDialog('results'); }, []);

    const value = useMemo(() => ({ isAdmin, signOut, openSignIn, openAddPlayer, openResults }),
        [isAdmin, signOut, openSignIn, openAddPlayer, openResults]);

    return (
        <AdminActionsContext.Provider value={value}>
            {children}
            <LoginDialog open={dialog === 'signin'} onClose={close} />
            <AddPlayer open={dialog === 'player'} onClose={close} />
            {dialog === 'results' && tournament?.is_official === false ? (
                <UnofficialTournamentDialog key={tournament.date} open tournament={tournament} onClose={close} />
            ) : (
                <RankSubmission open={dialog === 'results'} onClose={close} initialData={tournament} />
            )}
        </AdminActionsContext.Provider>
    );
};

export const useAdminActions = () => {
    const ctx = useContext(AdminActionsContext);
    if (!ctx) throw new Error('useAdminActions must be used inside AdminActionsProvider');
    return ctx;
};
