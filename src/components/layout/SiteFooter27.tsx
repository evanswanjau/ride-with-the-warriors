import { Link } from 'react-router-dom';
import logoWhite from '../../assets/logos/web/logo_white.webp';
import { heroCta } from '../../config/cta';
import { useAuth } from '../../context/AuthContext';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { useEdition } from '../../hooks/useEdition';
import { FOOTER27 } from './nav27';
import './site27.css';

/** The 2027 footer. Past rides live here, not in the menu. */
const SiteFooter27 = () => {
    const cta = heroCta(useCurrentEvent());
    const edition = useEdition();
    const { account } = useAuth();
    const when = [edition.ordinal && `${edition.ordinal} edition`, edition.rideDay].filter(Boolean).join(', ');

    return (
        <footer className="k-root k-dark s27-foot">
            <div className="k-wrap s27-foot__cols">
                <div className="s27-foot__about">
                    <Link to="/" className="s27-brand">
                        <img src={logoWhite} alt="Airborne Fraternity emblem" width={50} height={51} loading="lazy" />
                        <span>Ride With<br />The Warriors</span>
                    </Link>
                    <p>A cycling event uniting civilians and soldiers, by the KDF Airborne Fraternity.{when && ` ${when}.`}</p>
                    <Link to="/about#going-green" className="k-chip">Going green</Link>
                </div>
                {FOOTER27.map((col, i) => (
                    <nav key={col.title} aria-label={col.title}>
                        <p className="k-eye">{col.title}</p>
                        {i === 2 && <Link to={cta.to}>{cta.label}</Link>}
                        {col.links.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
                        {i === 2 && <Link to={account ? '/account' : '/login'}>{account ? 'My account' : 'Log in'}</Link>}
                    </nav>
                ))}
            </div>
            <div className="k-wrap s27-foot__end">
                <span>
                    © {new Date().getFullYear()} Ride With The Warriors. All rights reserved. Designed and maintained by{' '}
                    <a href="https://wa.me/254707837313" target="_blank" rel="noopener noreferrer">Cody Developers</a>.
                </span>
                <span><Link to="/privacy-policy">Privacy policy</Link> · <Link to="/terms-and-conditions">Terms and conditions</Link></span>
            </div>
        </footer>
    );
};

export default SiteFooter27;
