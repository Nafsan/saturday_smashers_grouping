import React, { useState, useEffect, useMemo } from 'react';
import {
    Trophy,
    Search,
    TrendingUp,
    Users,
    Loader2,
    RefreshCw,
    X,
    Filter,
    BarChart3,
    Info
} from 'lucide-react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    IconButton,
    Checkbox,
    FormControlLabel,
    FormGroup,
    Autocomplete,
    TextField,
    Box,
    Chip
} from '@mui/material';
import { fetchRankingProxy } from '../api/client';
import { parseNationalRankingHTML } from '../logic/nationalRankingParser';
import { isAdminAuthenticated, refreshAdminSession } from '../utils/cookieUtils';
import './NationalRanking.scss';

const PAGE_SIZE = 50;
const CATEGORIES = [
    { id: 'men', label: 'Men', url: 'https://bttf.org.bd/mens-ranking/' },
    { id: 'women', label: 'Women', url: 'https://bttf.org.bd/womens-ranking/' },
    { id: 'boys_u19', label: 'Boys U19', url: 'https://bttf.org.bd/u19-boys-ranking/' },
    { id: 'girls_u19', label: 'Girls U19', url: 'https://bttf.org.bd/u19-girls-ranking/' },
];

const NationalRanking = () => {
    const [activeTab, setActiveTab] = useState('men');
    const [loading, setLoading] = useState(false);
    const [loadingStep, setLoadingStep] = useState(0);
    const [rankings, setRankings] = useState({
        men: [],
        women: [],
        boys_u19: [],
        girls_u19: []
    });
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);

    // Comparison Dialog State
    const [isCompareDialogOpen, setIsCompareDialogOpen] = useState(false);
    const [comparePlayers, setComparePlayers] = useState([]);

    // Player Details Dialog State
    const [selectedPlayer, setSelectedPlayer] = useState(null);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
    const [isAdmin, setIsAdmin] = useState(isAdminAuthenticated());

    useEffect(() => {
        const syncAdmin = () => setIsAdmin(isAdminAuthenticated());
        window.addEventListener('authStatusChanged', syncAdmin);
        refreshAdminSession();
        return () => window.removeEventListener('authStatusChanged', syncAdmin);
    }, []);

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const steps = [
        "Idle",
        "Fetching data from BTTF website...",
        "Processing ranking data...",
        "Ready"
    ];

    useEffect(() => {
        // Initial fetch for Men's ranking
        fetchRankingByCategory('men');
    }, []);

    const fetchRankingByCategory = async (categoryId, forceRefresh = false) => {
        // If data already exists and not forcing refresh, don't fetch
        if (!forceRefresh && rankings[categoryId].length > 0) return;

        setLoading(true);
        setError(null);
        setLoadingStep(1);

        const cat = CATEGORIES.find(c => c.id === categoryId);

        try {
            const data = await fetchRankingProxy(cat.url, forceRefresh);
            setLoadingStep(2);
            const parsedData = parseNationalRankingHTML(data.html);

            setRankings(prev => ({
                ...prev,
                [categoryId]: parsedData
            }));
            setLoadingStep(3);
        } catch (err) {
            console.error(`Failed to fetch ${cat.label}:`, err);
            setError(`Failed to fetch ${cat.label} ranking data.`);
        } finally {
            setLoading(false);
        }
    };

    const handleTabChange = (tabId) => {
        setActiveTab(tabId);
        fetchRankingByCategory(tabId);
    };

    const handleRefreshAll = () => {
        // Refresh the current tab forcibly
        fetchRankingByCategory(activeTab, true);
    };

    const getVal = (obj, conceptualKey) => {
        if (!obj) return '';
        const mapping = {
            'SN': ['SN', 'S.N.', 'SL', 'S.L.', 'Serial No', 'Serial', 'S/N'],
            'Pos': ['Pos', 'Position', 'Rank', 'Ranking'],
            'Player': ['Player', 'Players', 'Name', 'Player Name'],
            'Total': ['Total Point', 'Total', 'Points', 'Total Points', 'Point']
        };
        const possibilities = (mapping[conceptualKey] || []).map(s => s.toUpperCase());
        const foundKey = Object.keys(obj).find(k => possibilities.includes(k.trim().toUpperCase()));
        return foundKey ? obj[foundKey] : '';
    };

    const currentData = rankings[activeTab] || [];

    // Each player's place in the full federation list, so a search never renumbers them.
    const positions = useMemo(() => new Map(currentData.map((row, i) => [row, getVal(row, 'Pos') || i + 1])), [currentData]);
    const positionOf = (row) => positions.get(row) || getVal(row, 'Pos');

    // Dynamically get headers from the first row of data, excluding structural ones
    const tableHeaders = useMemo(() => {
        if (currentData.length === 0) return [];
        const structural = ['SN', 'S.N.', 'SL', 'S.L.', 'SERIAL NO', 'SERIAL', 'S/N', 'POS', 'POSITION', 'RANK', 'RANKING', 'PLAYER', 'PLAYERS', 'NAME', 'PLAYER NAME', 'TOTAL POINT', 'TOTAL', 'TOTAL POINTS', 'POINTS', 'POINT'];
        return Object.keys(currentData[0]).filter(h => {
            const up = h.trim().toUpperCase();
            return !structural.includes(up);
        });
    }, [currentData]);

    const filteredRankings = useMemo(() => {
        if (!searchQuery.trim()) return currentData;

        const query = searchQuery.toLowerCase().trim();
        return currentData.filter(player => {
            const playerName = String(getVal(player, 'Player') || '').toLowerCase();
            return playerName.includes(query);
        });
    }, [currentData, searchQuery]);

    // Federation lists run to hundreds of players; render them a page at a time.
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    useEffect(() => { setVisibleCount(PAGE_SIZE); }, [activeTab, searchQuery]);
    const shownRankings = filteredRankings.slice(0, visibleCount);
    const remaining = filteredRankings.length - shownRankings.length;

    const handleCompareToggle = (player) => {
        const playerName = getVal(player, 'Player');
        if (comparePlayers.find(p => getVal(p, 'Player') === playerName)) {
            setComparePlayers(prev => prev.filter(p => getVal(p, 'Player') !== playerName));
        } else {
            if (comparePlayers.length >= 10) {
                alert("You can compare at most 10 players at a time.");
                return;
            }
            setComparePlayers(prev => [...prev, player]);
        }
    };

    const chartData = useMemo(() => {
        if (comparePlayers.length === 0 || tableHeaders.length === 0) return [];

        return tableHeaders.map(key => {
            const dataPoint = { name: key };
            comparePlayers.forEach(p => {
                const pName = getVal(p, 'Player');
                dataPoint[pName] = p[key] || 0;
            });
            return dataPoint;
        });
    }, [comparePlayers, tableHeaders]);

    const COLORS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16', '#6366F1', '#D946EF'];

    const header = (
        <>
            <div className="page-head">
                <div>
                    <h1>National ranking</h1>
                    <p>Bangladesh Table Tennis Federation official rankings, with points from each tournament</p>
                </div>
                <div className="head-acts">
                    <button type="button" className="btn sec" onClick={() => setIsCompareDialogOpen(true)}>
                        <BarChart3 size={17} aria-hidden="true" />
                        <span>Comparison View ({comparePlayers.length})</span>
                    </button>
                    {isAdmin && (
                        <button type="button" className="btn sec" onClick={handleRefreshAll} disabled={loading}>
                            {loading ? <Loader2 className="spin" size={17} aria-hidden="true" /> : <RefreshCw size={17} aria-hidden="true" />}
                            <span>Refresh Data</span>
                        </button>
                    )}
                </div>
            </div>
            <div className="chips" role="group" aria-label="Ranking category">
                {CATEGORIES.map(cat => (
                    <button key={cat.id} type="button" className="fchip" aria-pressed={activeTab === cat.id} onClick={() => handleTabChange(cat.id)}>
                        {cat.label}
                    </button>
                ))}
            </div>
        </>
    );

    if (loading && currentData.length === 0) {
        return (
            <div className="page national-ranking">
                {header}
                <section className="card" role="status">
                    <div className="empty">
                        <Loader2 className="spin" size={32} aria-hidden="true" />
                        <h3>Fetching Rankings</h3>
                        <p>{steps[loadingStep]}</p>
                    </div>
                </section>
            </div>
        );
    }

    const isComparing = (name) => comparePlayers.some(p => getVal(p, 'Player') === name);

    return (
        <div className="page national-ranking">
            {header}

            <label className="search-field">
                <Search size={16} aria-hidden="true" />
                <input
                    type="text"
                    inputMode="search"
                    enterKeyHint="search"
                    aria-label="Search by player name"
                    placeholder="Search by player name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                    <button type="button" className="clear-search" aria-label="Clear search" onClick={() => setSearchQuery('')}>
                        <X size={16} />
                    </button>
                )}
            </label>

            {filteredRankings.length === 0 ? (
                <section className="card"><div className="empty">
                    <b>{loading ? 'Loading ranking data...' : 'No players found matching your search.'}</b>
                </div></section>
            ) : isMobile ? (
                <ul className="nr-cards" aria-label="Players">
                    {shownRankings.map((player, index) => {
                        const playerName = getVal(player, 'Player');
                        const pos = positionOf(player);
                        return (
                            <li key={index}>
                                <button type="button" className={`card nr-card${isComparing(playerName) ? ' comparing' : ''}`} onClick={() => setSelectedPlayer(player)}>
                                    <span className="nr-card__top">
                                        <span className={`nr-pos num${Number(pos) <= 3 ? ` r${Number(pos)}` : ''}`}>{pos}</span>
                                        <b className="nr-card__name">{playerName}</b>
                                        <span className="nr-total num">{getVal(player, 'Total')}<small>points</small></span>
                                    </span>
                                    {tableHeaders.length > 0 && (
                                        <span className="nr-points" aria-label={`Points by tournament for ${playerName}`}>
                                            {tableHeaders.map(h => (
                                                <span key={h} className={`nr-pt${player[h] ? '' : ' nr-pt--none'}`}>
                                                    <small>{h}</small><b className="num">{player[h] || '–'}</b>
                                                </span>
                                            ))}
                                        </span>
                                    )}
                                </button>
                            </li>
                        );
                    })}
                </ul>
            ) : (
                <section className="card flush">
                    <div className="table-scroll">
                        <table className="data-table nr-table">
                            <thead>
                                <tr>
                                    <th scope="col">Pos</th>
                                    <th scope="col">Player Name</th>
                                    {tableHeaders.map(h => <th key={h} scope="col" className="r">{h}</th>)}
                                    <th scope="col" className="r">Total Point</th>
                                </tr>
                            </thead>
                            <tbody>
                                {shownRankings.map((player, index) => {
                                    const playerName = getVal(player, 'Player');
                                    const pos = positionOf(player);
                                    return (
                                        <tr key={index} className={isComparing(playerName) ? 'comparing' : undefined} onClick={() => setSelectedPlayer(player)} title="Click for details">
                                            <td><span className={`nr-pos num${Number(pos) <= 3 ? ` r${Number(pos)}` : ''}`}>{pos}</span></td>
                                            <td className="nr-table__name">{playerName}</td>
                                            {tableHeaders.map(h => <td key={h} className={`r num${player[h] ? '' : ' muted'}`}>{player[h] || '–'}</td>)}
                                            <td className="r num strong">{getVal(player, 'Total')}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {remaining > 0 && (
                <button type="button" className="btn sec nr-more" onClick={() => setVisibleCount(c => c + PAGE_SIZE)}>
                    Show {Math.min(PAGE_SIZE, remaining)} more ({remaining} left)
                </button>
            )}

            {/* Comparison Dialog */}
            <Dialog
                open={isCompareDialogOpen}
                onClose={() => setIsCompareDialogOpen(false)}
                maxWidth={false}
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: '20px',
                        background: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-main)',
                        backgroundImage: 'none',
                        width: isMobile ? '97%' : '90%',
                        maxWidth: isMobile ? 'none' : '1050px',
                        margin: isMobile ? '8px' : 'auto'
                    }
                }}
            >
                <DialogTitle sx={{ borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <TrendingUp size={24} color="var(--accent-primary)" />
                        Player Performance Comparison
                    </div>
                    <IconButton onClick={() => setIsCompareDialogOpen(false)} sx={{ color: 'var(--text-secondary)' }}>
                        <X size={20} />
                    </IconButton>
                </DialogTitle>
                <DialogContent sx={{ p: 4 }}>
                    <Box sx={{ mb: 4 }}>
                        <Autocomplete
                            multiple
                            options={currentData}
                            value={comparePlayers}
                            getOptionLabel={(option) => option['Players'] || option['Player'] || ''}
                            isOptionEqualToValue={(option, value) => (option['Players'] || option['Player']) === (value['Players'] || value['Player'])}
                            onChange={(event, newValue) => {
                                setComparePlayers(newValue);
                            }}
                            renderInput={(params) => (
                                <TextField
                                    {...params}
                                    label="Search and select players to compare"
                                    variant="outlined"
                                    sx={{
                                        '& .MuiOutlinedInput-root': {
                                            color: 'var(--text-primary)',
                                            '& fieldset': { borderColor: 'var(--border-main)' },
                                            '&:hover fieldset': { borderColor: 'var(--accent-primary)' },
                                            '&.Mui-focused fieldset': { borderColor: 'var(--accent-primary)' },
                                        },
                                        '& .MuiInputLabel-root': { color: 'var(--text-muted)' },
                                        '& .MuiChip-root': {
                                            backgroundColor: 'var(--border-subtle)',
                                            color: 'var(--accent-primary)',
                                            fontWeight: 600,
                                            border: '1px solid var(--border-main)',
                                            '& .MuiChip-deleteIcon': {
                                                color: 'var(--accent-primary)',
                                                opacity: 0.8,
                                                '&:hover': { opacity: 1 }
                                            }
                                        }
                                    }}
                                />
                            )}
                        />
                    </Box>

                    {comparePlayers.length === 0 ? (
                        <div className="empty-compare">
                            <Users size={48} strokeWidth={1} />
                            <p>No players selected for comparison.</p>
                            <span>Search for players above to start comparing.</span>
                        </div>
                    ) : (
                        <div className="compare-content">
                            <div className="chart-container">
                                <ResponsiveContainer width="100%" height={400}>
                                    <LineChart data={chartData}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)' }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)' }} />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: 'var(--bg-surface-elevated)',
                                                borderRadius: '12px',
                                                border: '1px solid var(--border-main)',
                                                boxShadow: 'var(--shadow-lg)',
                                                color: 'var(--text-primary)'
                                            }}
                                            itemStyle={{ fontSize: '12px', color: 'var(--text-primary)' }}
                                        />
                                        <Legend />
                                        {comparePlayers.map((player, index) => {
                                            const pName = player['Players'] || player['Player'];
                                            return (
                                                <Line
                                                    key={pName}
                                                    type="monotone"
                                                    dataKey={pName}
                                                    stroke={COLORS[index % COLORS.length]}
                                                    strokeWidth={3}
                                                    dot={{ r: 4 }}
                                                    activeDot={{ r: 6 }}
                                                />
                                            );
                                        })}
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 3, borderTop: '1px solid var(--border-subtle)' }}>
                    <Button onClick={() => setComparePlayers([])} color="error">Clear All</Button>
                    <Button onClick={() => setIsCompareDialogOpen(false)} variant="contained">Close</Button>
                </DialogActions>
            </Dialog>

            {/* Player Details Dialog */}
            <Dialog
                open={!!selectedPlayer}
                onClose={() => setSelectedPlayer(null)}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: '20px',
                        background: 'var(--bg-card)',
                        color: 'var(--text-primary)',
                        border: '1px solid var(--border-main)',
                        backgroundImage: 'none',
                        width: isMobile ? '97%' : '100%',
                        maxWidth: isMobile ? 'none' : '600px',
                        margin: isMobile ? '8px' : 'auto'
                    }
                }}
            >
                <DialogTitle sx={{ borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Info size={24} color="var(--accent-primary)" />
                        Player Details
                    </div>
                    <IconButton onClick={() => setSelectedPlayer(null)} sx={{ color: 'var(--text-secondary)' }}>
                        <X size={20} />
                    </IconButton>
                </DialogTitle>
                <DialogContent sx={{ p: isMobile ? 2 : 4 }}>
                    {selectedPlayer && (
                        <div className="player-detail-view">
                            <div className="detail-header-new">
                                <h3 className="player-name">{getVal(selectedPlayer, 'Player')}</h3>
                                <div className="player-meta-info">
                                    <div className="meta-card pos">
                                        <Trophy size={16} />
                                        <div className="text-content">
                                            <span className="meta-label">Position</span>
                                            <span className="meta-value">#{positionOf(selectedPlayer)}</span>
                                        </div>
                                    </div>
                                    <div className="meta-card sn">
                                        <Users size={16} />
                                        <div className="text-content">
                                            <span className="meta-label">Serial No</span>
                                            <span className="meta-value">{getVal(selectedPlayer, 'SN')}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="point-breakdown-section">
                                <div className="section-title">
                                    <span>Tournament Breakdown</span>
                                </div>
                                <div className="breakdown-table-new">
                                    <div className="table-head">
                                        <span>Tournament</span>
                                        <span className="text-right">Points</span>
                                    </div>
                                    <div className="table-body">
                                        {tableHeaders.map(key => {
                                            const value = selectedPlayer[key];
                                            if (value === undefined) return null;

                                            return (
                                                <div key={key} className="table-row">
                                                    <span className="tournament-name">{key}</span>
                                                    <span className="tournament-points">{value}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            <div className="detail-footer-new">
                                <div className="total-display">
                                    <span className="total-label">Final Score</span>
                                    <span className="total-value">{getVal(selectedPlayer, 'Total')}</span>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2, borderTop: '1px solid var(--border-subtle)' }}>
                    <Button
                        onClick={() => {
                            handleCompareToggle(selectedPlayer);
                            setSelectedPlayer(null);
                            setIsCompareDialogOpen(true);
                        }}
                        variant="outlined"
                        color="primary"
                        startIcon={<TrendingUp size={16} />}
                    >
                        Compare
                    </Button>
                    <Button onClick={() => setSelectedPlayer(null)} variant="contained">Close</Button>
                </DialogActions>
            </Dialog>

            {error && (
                <div className="error-toast">
                    <p>{error}</p>
                    <button onClick={() => setError(null)}>Close</button>
                </div>
            )}
        </div>
    );
};

export default NationalRanking;
