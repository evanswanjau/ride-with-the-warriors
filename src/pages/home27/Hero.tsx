/**
 * Home hero, 2027: one rider photo behind, stencil headline, countdown plate and the yellow
 * strip. Picked by Evans on 20 December 2026 (docs/redesign-2027/HANDOFF.md, "Hero decision").
 * From 1024px it carries its own menu; the shared Navbar takes over once the page scrolls,
 * and on phones throughout (navbar.css, .is-over-hero).
 */
import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import logoWhite from '../../assets/logos/web/logo_white.webp';
import Countdown from '../../components/common/Countdown';
import { primaryCta } from '../../config/cta';
import { isOn } from '../../config/features';
import { useAuth } from '../../context/AuthContext';
import { HERO_HIGHLIGHT, highlightImgProps } from '../../data/highlights';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { useEdition } from '../../hooks/useEdition';
import { TagLink, TextLink } from '../../kit';
import './hero.css';

const MENU = [
    { label: 'Circuits', to: '/circuits' },
    { label: 'About', to: '/about' },
    { label: 'FAQs', to: '/faqs' },
    { label: 'Contact', to: '/contact' },
    ...(isOn('donate') ? [{ label: 'Donate', to: '/donate' }] : []),
    { label: 'Raffle', to: '/raffle/step/1' },
];

const RankStripes = () => (
    <svg width="54" height="50" viewBox="0 0 54 50" aria-hidden="true" className="h27-rank">
        {[4, 20, 36].map((y) => <path key={y} d={`M4 ${y + 10} L27 ${y} L50 ${y + 10}`} />)}
    </svg>
);

const Hero = () => {
    const current = useCurrentEvent();
    const edition = useEdition();
    const { account } = useAuth();
    const cta = primaryCta(current);
    // The date is right beside the button, so before registration opens the year is left off.
    const label = current.registration === 'upcoming' ? 'Pre-register' : cta.label;
    const strip = [
        edition.rideDay,
        edition.venue,
        edition.riderCap ? `${edition.riderCap.toLocaleString('en-US')} places` : null,
    ].filter((s): s is string => !!s);

    return (
        <section className="k-root k-dark h27">
            <div className="h27-photo">
                <img {...highlightImgProps(HERO_HIGHLIGHT, '(min-width: 1024px) 133vw, 185vw')} fetchPriority="high" data-testid="home-hero-img" />
            </div>
            <div className="h27-fade" aria-hidden="true" />

            <div className="h27-top">
                <Link to="/" className="h27-logo">
                    <img src={logoWhite} alt="Airborne Fraternity emblem" width={50} height={51} />
                    <span>Ride With<br />The Warriors</span>
                </Link>
                <nav aria-label="Main" className="h27-nav">
                    {MENU.map((m) => <Link key={m.to} to={m.to}>{m.label}</Link>)}
                    <Link to={account ? '/account' : '/login'} className="h27-login">{account ? 'My account' : 'Log in'}</Link>
                    <TagLink to={cta.to} variant="gold" small>{label}</TagLink>
                </nav>
            </div>

            <div className="h27-body">
                <div className="h27-eye">
                    <RankStripes />
                    <p>
                        KDF Airborne Fraternity<br />
                        {[edition.ordinal && `${edition.ordinal} edition`, edition.rideDayShort].filter(Boolean).join(' · ') || ' '}
                    </p>
                </div>
                <h1>
                    <span>Ride for </span><span>the </span><span><em>warrior</em> </span><span>within</span>
                </h1>
                <p className="h27-sub">A ride for soldiers' mental health.</p>
                <div className="h27-go">
                    <TagLink to={cta.to} variant="gold">{label}</TagLink>
                    <TextLink to="/circuits">See the routes</TextLink>
                </div>
            </div>

            <Countdown className="h27-count" />

            <div className="h27-tape">
                {strip.map((s, i) => (
                    <Fragment key={s}>
                        {i > 0 && <span aria-hidden="true" className="h27-slash">///</span>}
                        <span>{s}</span>
                    </Fragment>
                ))}
            </div>
        </section>
    );
};

export default Hero;
