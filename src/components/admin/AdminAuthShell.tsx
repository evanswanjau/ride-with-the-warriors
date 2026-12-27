import type { ReactNode } from 'react';
import { useState } from 'react';
import { AiOutlineArrowLeft, AiOutlineMoon, AiOutlineSun } from 'react-icons/ai';
import logo from '../../assets/logos/web/logo_white.webp';
import './admin.css';
import './AdminLogin.css';

/** The admin sign-in frame: back link, theme toggle, emblem, and one card. */
export default function AdminAuthShell({ onBack, children }: { onBack: () => void; children: ReactNode }) {
    const [dm, setDm] = useState(() => localStorage.getItem('adminTheme') === 'dark');
    const toggleTheme = () => {
        localStorage.setItem('adminTheme', dm ? 'light' : 'dark');
        setDm(!dm);
    };

    return (
        <div className={`al-root ${dm ? 'dark' : 'light'}`}>
            <div className="al-topbar">
                <button className="ad-hbtn ad-hbtn-ghost" onClick={onBack}><AiOutlineArrowLeft /> Back to Home</button>
                <button className="ad-hbtn ad-hbtn-icon" onClick={toggleTheme} title="Toggle theme" aria-label="Toggle theme">{dm ? <AiOutlineSun /> : <AiOutlineMoon />}</button>
            </div>
            <main className="al-main">
                <div className="al-brand"><img src={logo} alt="" /> Ride With The Warriors</div>
                {children}
                <p className="al-footnote">Sign-ins are logged.</p>
            </main>
        </div>
    );
}
