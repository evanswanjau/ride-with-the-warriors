import { Suspense, useCallback, useEffect, useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import type { AdminUser } from '../../types';
import { LuKeyRound, LuMoon, LuLogOut, LuSun } from 'react-icons/lu';
import logo from '../../assets/logos/web/logo_white.webp';
import { useAdminYear } from './hooks/useAdminYear';
import { firstPage, mayOpen, menuFor, pageOf } from './nav';
import NoAccess from './NoAccess';
import PasswordWindow from './PasswordWindow';
import Avatar from './ui/Avatar';
import { LoadingOverlay } from './ui/Feedback';
import Notice from './ui/Notice';
import type { AdminShell } from './useAdminShell';
import './admin.css';
import './ui/ui.css';
import './office.css';

interface AdminLayoutProps {
    admin: AdminUser | null;
    onLogout: () => void;
}

const PageLoading = () => <div className="ad-panel-rel" style={{ minHeight: 240 }}><LoadingOverlay /></div>;

/** Side menu and the current page. On a phone the top of the menu is a bar and the rest opens from a button. */
export default function AdminLayout({ admin, onLogout }: AdminLayoutProps) {
    const [dark, setDark] = useState(() => localStorage.getItem('adminTheme') === 'dark');
    const [menuOpen, setMenuOpen] = useState(false);
    const [changing, setChanging] = useState(false);
    const [notice, setNotice] = useState<string | null>(null);
    const closeNotice = useCallback(() => setNotice(null), []);

    useEffect(() => { localStorage.setItem('adminTheme', dark ? 'dark' : 'light'); }, [dark]);

    const access = `${admin?.role}|${admin?.areas}`;
    const { year, years, ready, setYear, event, reloadEvents } = useAdminYear(access);
    // Page links keep only the year; other query values belong to the page they were set on.
    const yearSearch = year ? `?year=${year}` : '';

    const shell: AdminShell = { admin, dark, year, event, reloadEvents, notify: setNotice };

    const { pathname, search } = useLocation();
    const start = firstPage(admin);
    // The Overview is where signing in leads; someone without one starts at their desk.
    const page = mayOpen(admin, pathname) ? <Outlet key={`${year}|${access}`} context={shell} />
        : !pageOf(pathname).path && mayOpen(admin, start) ? <Navigate to={`${start}${search}`} replace /> : <NoAccess />;

    return (
        <div className={`ad-root ${dark ? 'ad-dark' : 'ad-light'}`}>
            <aside className="ad-side">
                <div className="ad-side-top">
                    <div className="ad-brand"><img src={logo} alt="" /> <span>Ride With The Warriors</span></div>
                    {years.length > 0 && (
                        <select className="ad-year-select" aria-label="Event year" value={year ?? ''} onChange={e => setYear(Number(e.target.value))}>
                            {years.map(y => <option key={y} value={y}>{y} ride</option>)}
                        </select>
                    )}
                    <button className="ad-menu-btn" aria-expanded={menuOpen} aria-controls="admin-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Menu'}</button>
                </div>
                <div id="admin-menu" className={`ad-menu${menuOpen ? ' open' : ''}`}>
                    <nav className="ad-sidebar" aria-label="Admin">
                        {menuFor(admin).map(({ title, items }) => (
                            <div key={title ?? 'top'} className="ad-nav-group">
                                {title && <div className="ad-nav-title">{title}</div>}
                                {items.map(({ path, label, icon: Icon }) => (
                                    <NavLink
                                        key={label}
                                        to={`/admin${path ? `/${path}` : ''}${yearSearch}`}
                                        end={!path}
                                        className={({ isActive }) => `ad-nav-btn${isActive ? ' active' : ''}`}
                                        onClick={() => setMenuOpen(false)}
                                    >
                                        <Icon aria-hidden />{label}
                                    </NavLink>
                                ))}
                            </div>
                        ))}
                    </nav>
                    <div className="ad-side-foot">
                        <Avatar name={admin?.name} />
                        <span>{admin?.name}</span>
                        <button aria-label={dark ? 'Light theme' : 'Dark theme'} title={dark ? 'Light theme' : 'Dark theme'} onClick={() => setDark(!dark)}>{dark ? <LuSun /> : <LuMoon />}</button>
                        <button aria-label="Change your password" title="Change your password" onClick={() => setChanging(true)}><LuKeyRound /></button>
                        <button aria-label="Sign out" title="Sign out" onClick={onLogout}><LuLogOut /></button>
                    </div>
                </div>
            </aside>

            <div style={{ minWidth: 0 }}>
                <main className="ad-main">
                    <Suspense fallback={<PageLoading />}>
                        {ready ? page : <PageLoading />}
                    </Suspense>
                </main>
            </div>
            {changing && <PasswordWindow onClose={() => setChanging(false)} onDone={() => { setChanging(false); setNotice('Password changed.'); }} />}
            <Notice message={notice} onClose={closeNotice} />
        </div>
    );
}
