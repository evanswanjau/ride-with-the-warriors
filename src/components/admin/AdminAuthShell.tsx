import { useState, type ReactNode } from 'react';
import { LuArrowLeft, LuMoon, LuSun } from 'react-icons/lu';
import logo from '../../assets/logos/web/logo_white.webp';
import { Button } from './ui/Button';
import './admin.css';
import './ui/ui.css';
import './AdminLogin.css';

/** The admin sign-in frame: back link, theme button, emblem, and one card with its title. */
export default function AdminAuthShell({ onBack, title, sub, children }: { onBack: () => void; title: string; sub: ReactNode; children: ReactNode }) {
    const [dark, setDark] = useState(() => localStorage.getItem('adminTheme') === 'dark');
    const toggleTheme = () => {
        localStorage.setItem('adminTheme', dark ? 'light' : 'dark');
        setDark(!dark);
    };
    const theme = dark ? 'Light theme' : 'Dark theme';

    return (
        <div className={`al-root ${dark ? 'dark' : 'light'}`}>
            <div className="al-topbar">
                <Button onClick={onBack}><LuArrowLeft aria-hidden /> Back to the website</Button>
                <Button onClick={toggleTheme} title={theme} aria-label={theme}>{dark ? <LuSun aria-hidden /> : <LuMoon aria-hidden />}</Button>
            </div>
            <main className="al-main">
                <div className="al-brand"><img src={logo} alt="" /> Ride With The Warriors</div>
                <div className="al-card">
                    <h1>{title}</h1>
                    <p>{sub}</p>
                    {children}
                </div>
                <p className="al-footnote">Sign-ins are logged.</p>
            </main>
        </div>
    );
}
