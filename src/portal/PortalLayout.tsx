import { Suspense } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { LuHouse, LuFlag, LuUsers, LuTicket, LuUser, LuWifiOff } from 'react-icons/lu';
import { PortalDataProvider, usePortalData } from './PortalData';
import { useInstallAction } from './InstallCard';
import logo from '../assets/logos/web/logo_white.webp';
import '../components/layout/site27.css';
import '../styles/portal.css';

const TABS = [
    { to: '/account', label: 'Home', icon: LuHouse, end: true },
    { to: '/account/entries', label: 'Entries', icon: LuFlag, end: false },
    { to: '/account/riders', label: 'Riders', icon: LuUsers, end: false },
    { to: '/account/tickets', label: 'Tickets', icon: LuTicket, end: false },
    { to: '/account/profile', label: 'Profile', icon: LuUser, end: false },
];

function OfflineBanner() {
    const { offline } = usePortalData();
    if (!offline) return null;
    return (
        <div className="rp-offline" role="status">
            <LuWifiOff size={18} aria-hidden /> You're offline. Showing what was saved on this device.
        </div>
    );
}

/** The links of least use, at the end of every screen. */
function Foot() {
    const { installed, start, steps } = useInstallAction();
    return (
        <footer className="rp-foot">
            <Link to="/" className="rp-linkbtn">Back to the website</Link>
            {!installed && <button type="button" className="rp-linkbtn" onClick={start}>Install the app</button>}
            {steps}
        </footer>
    );
}

/** Shell for /account/*: menu on the dark top on desktop, bottom tab bar on phones (the emblem is on Home only there). */
const PortalLayout = () => {
    const home = /^\/account\/?$/.test(useLocation().pathname);
    return (
        <PortalDataProvider>
            <div className="k-root rp-app">
                <OfflineBanner />
                <div className={`k-dark rp-site${home ? ' rp-site--home' : ''}`}>
                    <Link to="/" className="s27-brand">
                        <img src={logo} alt="Airborne Fraternity emblem" width={50} height={51} />
                        <span>Ride With<br />The Warriors</span>
                    </Link>
                    <nav className="rp-menu" aria-label="Account">
                        {TABS.map(t => <NavLink key={t.to} to={t.to} end={t.end}>{t.label}</NavLink>)}
                    </nav>
                </div>
                <main className="rp-main">
                    <Suspense fallback={<div className="k-dark rp-top" role="status" aria-label="Loading" />}><Outlet /></Suspense>
                    <Foot />
                </main>
                <nav className="rp-tabbar" aria-label="Account">
                    {TABS.map(t => (
                        <NavLink key={t.to} to={t.to} end={t.end} className="rp-tab">
                            <i aria-hidden><t.icon size={21} /></i>
                            <span>{t.label}</span>
                        </NavLink>
                    ))}
                </nav>
            </div>
        </PortalDataProvider>
    );
};

export default PortalLayout;
