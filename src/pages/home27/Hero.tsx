/**
 * Home hero, 2027: one rider photo behind, countdown plate and the yellow strip. Picked by
 * Evans on 20 December 2026; he then chose Unbounded over the stencil font.
 * The menu on top of it is SiteHeader27.
 */
import { Fragment } from 'react';
import Countdown from '../../components/common/Countdown';
import { heroCta } from '../../config/cta';
import { HERO_HIGHLIGHT, highlightImgProps } from '../../data/highlights';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { useEdition } from '../../hooks/useEdition';
import { TagLink, TextLink } from '../../kit';
import './hero.css';

const RankStripes = () => (
    <svg width="54" height="50" viewBox="0 0 54 50" aria-hidden="true" className="h27-rank">
        {[4, 20, 36].map((y) => <path key={y} d={`M4 ${y + 10} L27 ${y} L50 ${y + 10}`} />)}
    </svg>
);

const Hero = () => {
    const edition = useEdition();
    const cta = heroCta(useCurrentEvent());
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
                    <TagLink to={cta.to} variant="gold">{cta.label}</TagLink>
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
