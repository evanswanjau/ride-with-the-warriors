/**
 * The 2027 menu. Sits on the Home hero, then becomes a paper bar once the page scrolls.
 * Phones get a full-screen menu in a native <dialog>, which traps focus and closes on Escape.
 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import logoDark from '../../assets/logos/web/logo-sm.webp';
import logoWhite from '../../assets/logos/web/logo_white.webp';
import { heroCta } from '../../config/cta';
import { useAuth } from '../../context/AuthContext';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { TagButton, TagLink } from '../../kit';
import { MENU27 } from './nav27';
import './site27.css';

const Brand = ({ logo, onClick }: { logo: string; onClick?: () => void }) => (
    <Link to="/" className="s27-brand" onClick={onClick}>
        <img src={logo} alt="Airborne Fraternity emblem" width={50} height={51} />
        <span>Ride With<br />The Warriors</span>
    </Link>
);

const SiteHeader27 = () => {
    const cta = heroCta(useCurrentEvent());
    const { account } = useAuth();
    const [scrolled, setScrolled] = useState(false);
    const menu = useRef<HTMLDialogElement>(null);
    const mine = account ? { label: 'My account', to: '/account' } : { label: 'Log in', to: '/login' };

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 60);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const close = () => menu.current?.close();

    return (
        <header className={`k-root s27-head ${scrolled ? 's27-head--bar' : ''}`} data-site-header>
            <Brand logo={scrolled ? logoDark : logoWhite} />
            <nav aria-label="Main" className="s27-nav">
                {MENU27.map((m) => <Link key={m.to} to={m.to}>{m.label}</Link>)}
                <Link to={mine.to} className="s27-mine">{mine.label}</Link>
                <TagLink to={cta.to} variant="gold" small>{cta.label}</TagLink>
            </nav>
            <TagButton variant="gold" small className="s27-open" aria-label="Open menu" onClick={() => menu.current?.showModal()}>Menu</TagButton>

            <dialog ref={menu} className="s27-menu" aria-label="Menu">
                <div className="s27-menu__top">
                    <Brand logo={logoDark} onClick={close} />
                    <TagButton variant="outline" small onClick={close}>Close</TagButton>
                </div>
                <nav aria-label="Menu">
                    {[...MENU27, mine].map((m) => <Link key={m.to} to={m.to} onClick={close}>{m.label}</Link>)}
                </nav>
                <TagLink to={cta.to} full onClick={close}>{cta.label}</TagLink>
            </dialog>
        </header>
    );
};

export default SiteHeader27;
