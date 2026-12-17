import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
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
    const drawn = useSelector(state => state.app.isGroupsGenerated);
    if (drawn) return <GroupDisplay />;
    return <TournamentFixtureModal open onClose={() => navigate('/')} onGenerate={n => dispatch(generateGroupsAction(n))} />;
};
