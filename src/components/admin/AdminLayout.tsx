import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { AiOutlineMoon, AiOutlineSun } from 'react-icons/ai';
import type { AdminUser } from '../../types';
import logo from '../../assets/logos/web/logo_white.webp';
import { useAdminYear } from './hooks/useAdminYear';
import { NAV_GROUPS } from './nav';
import { hasRole } from './roles';
import { LoadingOverlay } from './ui/Feedback';
import type { AdminShell } from './useAdminShell';
import './admin.css';

interface AdminLayoutProps {
    admin: AdminUser | null;
    onLogout: () => void;
}

const PageLoading = () => <div className="ad-panel-rel" style={{ minHeight: 240 }}><LoadingOverlay /></div>;

/** Menu, top bar and the current page. On a phone the menu opens from a button. */
export default function AdminLayout({ admin, onLogout }: AdminLayoutProps) {
    const [dark, setDark] = useState(() => localStorage.getItem('adminTheme') === 'dark');
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => { localStorage.setItem('adminTheme', dark ? 'dark' : 'light'); }, [dark]);

    const { year, years, ready, setYear, riderCap } = useAdminYear();
    // Page links keep only the year; other query values belong to the page they were set on.
    const yearSearch = year ? `?year=${year}` : '';

    const shell: AdminShell = { admin, dark, year, riderCap };

    return (
        <div className={`ad-root ${dark ? 'ad-dark' : 'ad-light'}`}>
            <aside id="admin-menu" className={`ad-side${menuOpen ? ' open' : ''}`}>
                <div className="ad-brand"><img src={logo} alt="" /> Ride With The Warriors</div>
                <nav className="ad-sidebar" aria-label="Admin">
                    {NAV_GROUPS.map(({ title, items }) => (
                        <div key={title ?? 'top'} className="ad-nav-group">
                            {title && <div className="ad-nav-title">{title}</div>}
                            {items.filter(item => !item.minRole || hasRole(admin, item.minRole)).map(({ path, label, icon: Icon }) => (
                                <NavLink
                                    key={label}
                                    to={`/admin${path ? `/${path}` : ''}${yearSearch}`}
                                    end
                                    className={({ isActive }) => `ad-nav-btn${isActive ? ' active' : ''}`}
                                    onClick={() => setMenuOpen(false)}
                                >
                                    <Icon className="ad-nav-icon" /> {label}
                                </NavLink>
                            ))}
                        </div>
                    ))}
                </nav>
                <div className="ad-side-actions">
                    <button className="ad-hbtn ad-hbtn-ghost" onClick={() => setDark(!dark)}>{dark ? 'Light theme' : 'Dark theme'}</button>
                    <button className="ad-hbtn ad-hbtn-ghost" onClick={onLogout}>Sign out</button>
                </div>
            </aside>

            <div style={{ minWidth: 0 }}>
                <header className="ad-header">
                    <div className="ad-brand ad-header-brand"><img src={logo} alt="Ride With The Warriors" /></div>
                    <span className="ad-header-title">Admin Workspace &mdash; {admin?.name}</span>
                    <div className="ad-header-actions">
                        {years.length > 0 && (
                            <select className="ad-year-select" aria-label="Event year" value={year ?? ''} onChange={e => setYear(Number(e.target.value))}>
                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        )}
                        <button className="ad-hbtn ad-hbtn-icon ad-wide" onClick={() => setDark(!dark)} title="Toggle theme" aria-label="Toggle theme">
                            {dark ? <AiOutlineSun /> : <AiOutlineMoon />}
                        </button>
                        <button className="ad-hbtn ad-hbtn-ghost ad-wide" onClick={onLogout}>Sign out</button>
                        <button className="ad-hbtn ad-menu-btn" aria-expanded={menuOpen} aria-controls="admin-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Menu'}</button>
                    </div>
                </header>

                <main className="ad-main">
                    <Suspense fallback={<PageLoading />}>
                        {ready ? <Outlet key={year} context={shell} /> : <PageLoading />}
                    </Suspense>
                </main>
            </div>
        </div>
    );
}
