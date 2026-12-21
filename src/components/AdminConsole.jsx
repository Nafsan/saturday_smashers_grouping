import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DollarSign, Settings as SettingsIcon, Wallet, Receipt, Users } from 'lucide-react';
import { Tabs, Tab } from '@mui/material';
import AddTournamentCosts from './AddTournamentCosts';
import FundSettings from './FundSettings';
import RecordPayment from './RecordPayment';
import AddPlayerMiscCost from './AddPlayerMiscCost';
import ManagePlayers from './ManagePlayers';
import PasswordDialog from './PasswordDialog';
import { isAdminAuthenticated } from '../utils/cookieUtils';
import './AdminConsole.scss';

/** Tools in tab order; the key is used in links such as /fund/admin?tab=payment. */
const TOOLS = [
    { key: 'players', label: 'Manage Players', icon: Users, Panel: ManagePlayers },
    { key: 'payment', label: 'Record Payment', icon: Wallet, Panel: RecordPayment },
    { key: 'misc', label: 'Player Misc Costs', icon: Receipt, Panel: AddPlayerMiscCost },
    { key: 'costs', label: 'Tournament Costs', icon: DollarSign, Panel: AddTournamentCosts },
    { key: 'settings', label: 'Settings', icon: SettingsIcon, Panel: FundSettings },
];

const AdminConsole = () => {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const [isAuthenticated, setIsAuthenticated] = useState(isAdminAuthenticated);

    useEffect(() => {
        const syncSession = () => setIsAuthenticated(isAdminAuthenticated());
        window.addEventListener('authStatusChanged', syncSession);
        return () => window.removeEventListener('authStatusChanged', syncSession);
    }, []);

    if (!isAuthenticated) {
        return (
            <PasswordDialog
                open
                onSuccess={() => setIsAuthenticated(true)}
                onCancel={() => navigate('/fund')}
                title="Admin Authentication Required"
                description="Sign in with an approved Google account to access the admin console."
            />
        );
    }

    const index = Math.max(0, TOOLS.findIndex(t => t.key === params.get('tab')));
    const { Panel } = TOOLS[index];
    const select = (i) => setParams(i === 0 ? {} : { tab: TOOLS[i].key }, { replace: true });

    return (
        <div className="page admin-console">
            <div className="page-head">
                <div><h1>Admin console</h1><p>Players, payments, costs and fund settings</p></div>
            </div>
            <Tabs value={index} onChange={(e, i) => select(i)} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile
                aria-label="Admin console sections" className="admin-console__tabs">
                {TOOLS.map(({ key, label, icon: Icon }) => <Tab key={key} icon={<Icon size={18} />} label={label} iconPosition="start" />)}
            </Tabs>
            <div className="card admin-console__panel">
                <Panel />
            </div>
        </div>
    );
};

export default AdminConsole;
