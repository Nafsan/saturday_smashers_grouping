import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector, useStore } from 'react-redux';
import GroupDisplay from '../components/GroupDisplay';
import TournamentFixtureModal from '../components/TournamentFixtureModal';
import { generateGroupsAction } from '../store/appSlice';

/*
 * Interim routes that host the existing screens inside the new app shell while
 * their redesigned pages are built. Each keeps the current behaviour intact.
 */

export const FixturePage = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const store = useStore();
    const drawn = useSelector(state => state.app.isGroupsGenerated);
    // The dialog calls onGenerate and then onClose; read the latest state so a
    // fresh draw stays on this page instead of being treated as a cancel.
    const handleClose = () => {
        if (!store.getState().app.isGroupsGenerated) navigate('/');
    };
    if (drawn) return <GroupDisplay />;
    return <TournamentFixtureModal open onClose={handleClose} onGenerate={n => dispatch(generateGroupsAction(n))} />;
};
