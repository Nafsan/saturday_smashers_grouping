import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
    fetchPlayersAsync, fetchHistoryAsync, fetchFundSettingsAsync,
    fetchDaysPlayedComparisonAsync, fetchTrophyLeaderboardAsync,
} from '../store/appSlice';

/** Loads the club data every page relies on, once per app start. */
export const useInitialData = () => {
    const dispatch = useDispatch();
    const status = useSelector(state => state.app.status);
    const started = useRef(false);

    useEffect(() => {
        if (status !== 'idle' || started.current) return;
        started.current = true;
        dispatch(fetchPlayersAsync()).then(() => dispatch(fetchHistoryAsync()));
        dispatch(fetchFundSettingsAsync());
        dispatch(fetchDaysPlayedComparisonAsync());
        dispatch(fetchTrophyLeaderboardAsync());
    }, [status, dispatch]);
};
