import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { getAllPlayers, calculateRankings } from '../logic/ranking';
import { generateGroups } from '../logic/grouping';
import { 
    fetchHistory, 
    addTournament, 
    updateTournament,
    updateUnofficialTournamentDetails,
    deleteTournament, 
    fetchPlayers,
    fetchFundSettings,
    fetchDaysPlayedComparison,
    fetchTrophyLeaderboard
} from '../api/client';
import { getThemeCookie, setThemeCookie } from '../utils/cookieUtils';
import { THEME_PREFERENCES, nextThemePreference } from '../theme/tokens';

// Async Thunks
export const fetchPlayersAsync = createAsyncThunk(
    'app/fetchPlayers',
    async () => {
        const players = await fetchPlayers();
        return players; // Return full player objects with id and name
    }
);

export const fetchHistoryAsync = createAsyncThunk(
    'app/fetchHistory',
    async () => {
        const data = await fetchHistory();
        return data;
    }
);

export const uploadRankingAsync = createAsyncThunk(
    'app/uploadRanking',
    async ({ tournamentData }, { dispatch }) => {
        await addTournament(tournamentData);
        return tournamentData; // Return data to update state optimistically or just trigger refetch
    }
);

export const updateRankingAsync = createAsyncThunk(
    'app/updateRanking',
    async ({ id, tournamentData }, { dispatch }) => {
        await updateTournament(id, tournamentData);
        return { id, tournamentData };
    }
);

export const updateUnofficialTournamentAsync = createAsyncThunk(
    'app/updateUnofficialTournament',
    async ({ id, details }) => {
        const savedDetails = await updateUnofficialTournamentDetails(id, details);
        return { id, details: savedDetails };
    }
);

export const deleteRankingAsync = createAsyncThunk(
    'app/deleteRanking',
    async ({ id }, { dispatch }) => {
        await deleteTournament(id);
        return id;
    }
);

export const addPlayerAsync = createAsyncThunk(
    'app/addPlayer',
    async ({ playerName }) => {
        const { addPlayer } = await import('../api/client');
        const player = await addPlayer(playerName);
        return player; // Return full player object
    }
);

export const updatePlayerAsync = createAsyncThunk(
    'app/updatePlayer',
    async ({ playerId, name, isGuest }) => {
        const { updatePlayer } = await import('../api/client');
        const changes = {};
        if (name !== undefined) changes.name = name;
        if (isGuest !== undefined) changes.is_guest = isGuest;
        try {
            return await updatePlayer(playerId, changes);
        } catch (error) {
            const detail = error.response?.data?.detail;
            throw new Error(typeof detail === 'string' ? detail : error.message);
        }
    }
);

export const fetchFundSettingsAsync = createAsyncThunk(
    'app/fetchFundSettings',
    async () => {
        const data = await fetchFundSettings();
        return data;
    }
);

export const fetchDaysPlayedComparisonAsync = createAsyncThunk(
    'app/fetchDaysPlayedComparison',
    async () => {
        const data = await fetchDaysPlayedComparison();
        return data;
    }
);

export const fetchTrophyLeaderboardAsync = createAsyncThunk(
    'app/fetchTrophyLeaderboard',
    async () => {
        const data = await fetchTrophyLeaderboard();
        return data;
    }
);


const initialState = {
    history: [],
    allPlayers: [],
    playersStatus: 'idle',
    playersError: null,
    selectedPlayers: [],
    rankedPlayers: [],
    groups: { groupA: [], groupB: [] },
    isGroupsGenerated: false,
    tournamentDate: new Date().toISOString().split('T')[0],
    customPlayers: [],
    temporaryPlayers: [], // { name, initialRank }
    groupGenerationMethod: 'snake', // 'snake' | 'random'
    status: 'idle', // 'idle' | 'loading' | 'succeeded' | 'failed'
    error: null,
    theme: THEME_PREFERENCES.includes(getThemeCookie()) ? getThemeCookie() : 'system',
    fundSettings: null,
    daysPlayedData: [],
    fundStatus: 'idle', // 'idle' | 'loading' | 'succeeded'
    analyticsStatus: 'idle', // 'idle' | 'loading' | 'succeeded'
    trophyLeaderboard: []
};

export const appSlice = createSlice({
    name: 'app',
    initialState,
    reducers: {
        togglePlayerSelection: (state, action) => {
            const playerName = action.payload;
            if (state.selectedPlayers.includes(playerName)) {
                state.selectedPlayers = state.selectedPlayers.filter(p => p !== playerName);
            } else {
                state.selectedPlayers.push(playerName);
            }
            state.rankedPlayers = [];
        },
        calculateRanks: (state) => {
            state.rankedPlayers = calculateRankings(state.history, state.selectedPlayers, state.temporaryPlayers);
        },
        generateGroupsAction: (state, action) => {
            const numGroups = action.payload || 2;
            if (state.rankedPlayers.length === 0) {
                state.rankedPlayers = calculateRankings(state.history, state.selectedPlayers, state.temporaryPlayers);
            }
            const groups = generateGroups(state.rankedPlayers, numGroups, state.groupGenerationMethod);
            state.groups = groups;
            state.isGroupsGenerated = true;
        },
        setGroupGenerationMethod: (state, action) => {
            state.groupGenerationMethod = action.payload;
        },
        resetGroups: (state) => {
            state.isGroupsGenerated = false;
            state.groups = { groupA: [], groupB: [] };
            state.rankedPlayers = [];
        },
        setTournamentDate: (state, action) => {
            state.tournamentDate = action.payload;
        },
        addNewPlayer: (state, action) => {
            const name = action.payload;
            if (!state.allPlayers.includes(name)) {
                state.allPlayers.push(name);
                state.allPlayers.sort();
                state.customPlayers.push(name);
                state.selectedPlayers.push(name);
                state.rankedPlayers = [];
            }
        },
        addTemporaryPlayer: (state, action) => {
            const { name, initialRank } = action.payload;

            // Add to allPlayers if not exists (legacy support for truly temporary players)
            if (!state.allPlayers.includes(name)) {
                state.allPlayers.push(name);
                state.allPlayers.sort();
            }

            // Always add/update temporary player record
            // Remove existing if any to avoid duplicates
            state.temporaryPlayers = state.temporaryPlayers.filter(tp => tp.name !== name);
            state.temporaryPlayers.push({ name, initialRank });

            // Ensure selected
            if (!state.selectedPlayers.includes(name)) {
                state.selectedPlayers.push(name);
            }

            state.rankedPlayers = [];
        },
        clearDraftState: (state) => {
            // Clear temporary players and selections
            // We do NOT remove from allPlayers anymore because all players are now real DB players
            state.temporaryPlayers = [];
            state.selectedPlayers = [];
            state.rankedPlayers = [];
        },
        toggleTheme: (state) => {
            state.theme = nextThemePreference(state.theme);
            setThemeCookie(state.theme);
        },
        setThemePreference: (state, action) => {
            if (!THEME_PREFERENCES.includes(action.payload)) return;
            state.theme = action.payload;
            setThemeCookie(state.theme);
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchPlayersAsync.pending, (state) => {
                state.playersStatus = 'loading';
                state.playersError = null;
            })
            .addCase(fetchPlayersAsync.fulfilled, (state, action) => {
                state.allPlayers = action.payload;
                state.playersStatus = 'succeeded';
            })
            .addCase(fetchPlayersAsync.rejected, (state, action) => {
                state.playersStatus = 'failed';
                state.playersError = action.error.message;
            })
            .addCase(fetchHistoryAsync.pending, (state) => {
                state.status = 'loading';
            })
            .addCase(fetchHistoryAsync.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.history = action.payload;
            })
            .addCase(fetchHistoryAsync.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.error.message;
            })
            .addCase(uploadRankingAsync.fulfilled, (state, action) => {
                const newTournament = action.payload;
                state.history = [newTournament, ...state.history];
                state.rankedPlayers = [];
            })
            .addCase(updateRankingAsync.fulfilled, (state, action) => {
                const { id, tournamentData } = action.payload;
                const index = state.history.findIndex(t => t.id === id);
                if (index !== -1) {
                    state.history[index] = tournamentData;
                }
                state.rankedPlayers = [];
            })
            .addCase(updateUnofficialTournamentAsync.fulfilled, (state, action) => {
                const tournament = state.history.find(t => t.id === action.payload.id);
                if (tournament) {
                    tournament.playlist_url = action.payload.details.playlist_url;
                    tournament.description = action.payload.details.description;
                }
            })
            .addCase(deleteRankingAsync.fulfilled, (state, action) => {
                const id = action.payload;
                state.history = state.history.filter(t => t.id !== id);
                state.rankedPlayers = [];
            })
            .addCase(addPlayerAsync.fulfilled, (state, action) => {
                const player = action.payload;
                if (!state.allPlayers.find(p => p.id === player.id)) {
                    state.allPlayers.push(player);
                    state.allPlayers.sort((a, b) => a.name.localeCompare(b.name));
                }
            })
            .addCase(updatePlayerAsync.fulfilled, (state, action) => {
                const updatedPlayer = action.payload;
                const index = state.allPlayers.findIndex(p => p.id === updatedPlayer.id);
                if (index !== -1) {
                    const oldName = state.allPlayers[index].name;
                    state.allPlayers[index] = updatedPlayer;
                    state.allPlayers.sort((a, b) => a.name.localeCompare(b.name));
                    if (oldName !== updatedPlayer.name) {
                        const rename = name => name === oldName ? updatedPlayer.name : name;
                        // API history and fixture selections store names rather than IDs.
                        state.history.forEach(tournament => tournament.ranks.forEach(rank => {
                            rank.players = rank.players.map(rename);
                        }));
                        state.selectedPlayers = state.selectedPlayers.map(rename);
                        state.customPlayers = state.customPlayers.map(rename);
                        [...state.temporaryPlayers, ...state.rankedPlayers,
                            ...Object.values(state.groups).flat(), ...state.trophyLeaderboard,
                        ].forEach(player => { player.name = rename(player.name); });
                        state.daysPlayedData.forEach(player => {
                            player.player_name = rename(player.player_name);
                        });
                    }
                }
            })
            .addCase(fetchFundSettingsAsync.pending, (state) => {
                state.fundStatus = 'loading';
            })
            .addCase(fetchFundSettingsAsync.fulfilled, (state, action) => {
                state.fundStatus = 'succeeded';
                state.fundSettings = action.payload;
            })
            .addCase(fetchDaysPlayedComparisonAsync.pending, (state) => {
                state.analyticsStatus = 'loading';
            })
            .addCase(fetchDaysPlayedComparisonAsync.fulfilled, (state, action) => {
                state.analyticsStatus = 'succeeded';
                state.daysPlayedData = action.payload;
            })
            .addCase(fetchTrophyLeaderboardAsync.fulfilled, (state, action) => {
                state.trophyLeaderboard = action.payload;
            });
    },
});

export const { togglePlayerSelection, calculateRanks, generateGroupsAction, resetGroups, setTournamentDate, addNewPlayer, addTemporaryPlayer, clearDraftState, toggleTheme, setThemePreference, setGroupGenerationMethod } = appSlice.actions;

// Selectors
export const selectAllPlayerNames = (state) => {
    const players = state.app.allPlayers;
    if (!players || players.length === 0) return [];
    
    // Filter out guest players from the primary player names list if needed, 
    // but usually this selector is used for grouping etc.
    // For now, let's keep it returning all names, but handle objects.
    return players.map(p => {
        if (typeof p === 'string') return p;
        if (p && typeof p === 'object' && p.name) return p.name;
        return String(p);
    }).sort((a, b) => a.localeCompare(b));
};

export const selectRegularPlayers = (state) => {
    const players = state.app.allPlayers;
    if (!players || players.length === 0) return [];
    return players.filter(p => !p.is_guest);
};

export const selectGuestPlayers = (state) => {
    const players = state.app.allPlayers;
    if (!players || players.length === 0) return [];
    return players.filter(p => p.is_guest);
};

export const selectAllPlayers = (state) => state.app.allPlayers;

export default appSlice.reducer;

