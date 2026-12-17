import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
    Flag, History, LayoutGrid, ShieldCheck, ClipboardCheck, UserPlus, LogOut, LogIn,
    Youtube, Github, Mail, Phone, Facebook, Linkedin, Shield, FileText, ChevronRight,
} from 'lucide-react';
import { setThemePreference } from '../store/appSlice';
import { useAdminActions } from '../context/AdminActionsContext';
import { CLUB, LINKS } from '../content/clubInfo';
import LegalDialog from '../components/LegalDialog';
import './MorePage.scss';

const Row = ({ icon: Icon, title, sub, to, href, onClick, chevron = true }) => {
    const inner = (
        <>
            <span className="row__icon"><Icon size={18} aria-hidden="true" /></span>
            <span className="row__main"><b>{title}</b>{sub && <span>{sub}</span>}</span>
            {chevron && <ChevronRight size={16} className="row__chev" aria-hidden="true" />}
        </>
    );
    if (to) return <Link className="row" to={to}>{inner}</Link>;
    if (href) return <a className="row" href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{inner}</a>;
    return <button type="button" className="row" onClick={onClick}>{inner}</button>;
};

const THEMES = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']];

const MorePage = () => {
    const dispatch = useDispatch();
    const theme = useSelector(state => state.app.theme);
    const { isAdmin, signOut, openSignIn, openAddPlayer, openResults } = useAdminActions();
    const [legal, setLegal] = useState(null);

    return (
        <div className="page more-page">
            <div className="page-head"><h1>More</h1></div>

            <div className="section-label">Explore</div>
            <div className="card flush"><div className="list">
                <Row icon={Flag} title="National ranking" sub="BTTF official lists" to="/national-ranking" />
                <Row icon={History} title="Tournament history" sub="Results, posters and videos" to="/history" />
                <Row icon={LayoutGrid} title="Create fixture" sub="Paste a list, draw groups and knockouts" to="/fixture" />
            </div></div>

            <div className="section-label">Admin</div>
            <div className="card flush"><div className="list">
                {isAdmin ? (
                    <>
                        <Row icon={ShieldCheck} title="Admin console" sub="Players, payments, costs and settings" to="/fund/admin" />
                        <Row icon={ClipboardCheck} title="Submit results" sub="Cup and Plate placings" onClick={() => openResults()} />
                        <Row icon={UserPlus} title="Add player" onClick={openAddPlayer} />
                        <Row icon={LogOut} title="Sign out" onClick={signOut} chevron={false} />
                    </>
                ) : (
                    <Row icon={LogIn} title="Admin sign-in" sub="Organisers only, with Google" onClick={openSignIn} />
                )}
            </div></div>

            <div className="section-label">Appearance</div>
            <div className="card">
                <div className="seg" role="group" aria-label="Theme">
                    {THEMES.map(([value, label]) => (
                        <button key={value} type="button" aria-pressed={theme === value} onClick={() => dispatch(setThemePreference(value))}>{label}</button>
                    ))}
                </div>
            </div>

            <div className="section-label">About</div>
            <div className="card">
                <p>{CLUB.tagline}</p>
                <div className="list">
                    <Row icon={Youtube} title="YouTube channel" sub="@saturday_smashers" href={LINKS.youtube} />
                    <Row icon={Mail} title={CLUB.email} sub="Email" href={LINKS.email} chevron={false} />
                    <Row icon={Phone} title={CLUB.phone} sub="Phone" href={LINKS.phone} chevron={false} />
                    <Row icon={Facebook} title="Facebook" href={LINKS.facebook} />
                    <Row icon={Linkedin} title="LinkedIn" href={LINKS.linkedin} />
                    <Row icon={Github} title="Source code" sub="GitHub" href={LINKS.source} />
                    <Row icon={Shield} title="Privacy" onClick={() => setLegal('privacy')} />
                    <Row icon={FileText} title="Terms" onClick={() => setLegal('terms')} />
                </div>
                <p className="muted more-page__copy">© {new Date().getFullYear()} {CLUB.owner}</p>
            </div>

            <LegalDialog kind={legal} onClose={() => setLegal(null)} />
        </div>
    );
};

export default MorePage;
