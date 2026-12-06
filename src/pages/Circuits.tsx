import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AiOutlineArrowRight, AiOutlineClockCircle, AiOutlineDollar, AiOutlineEnvironment } from 'react-icons/ai';
import { MdEmojiEvents } from 'react-icons/md';
import { CIRCUIT_HIGHLIGHTS, highlightImgProps, type CircuitId, type Highlight } from '../data/highlights';
import { publicApi } from '../publicApi';
import type { PricingCategory } from '../types';
import '../styles/circuits.css';
import { priceLine } from './circuitPrices';

interface CategoryCard {
    id: CircuitId;
    title: string;
    distance: string;
    subtitle: string;
    description: string;
    image: Highlight;
    isCompetitive?: boolean;
    time: string;
    route: string;
    accentColor: string;
}

const categories: CategoryCard[] = [
    {
        id: 'blitz',
        title: 'Blitz Circuit',
        distance: '120 KM',
        subtitle: 'Team / Individual — Competitive',
        description: 'The premier competitive long-distance category. Sub-categories include Vanguard/Junior (under 25), Airborne/Elite (25–39), Commanders (40–49), and Veterans (50+). Teams must include at least one lady.',
        image: CIRCUIT_HIGHLIGHTS.blitz,
        isCompetitive: true,
        time: '07:00 AM',
        route: 'USCL → Kibiko → Kimuka → Enkang Sidai Resort → USCL',
        accentColor: '#2d6a2d',
    },
    {
        id: 'recon',
        title: 'Recon Circuit',
        distance: '60 KM',
        subtitle: 'Team / Individual — Competitive',
        description: 'The intermediate competitive mid-distance category featuring experienced classification. Teams (must include a lady) and Individuals (male/female). Prize money available.',
        image: CIRCUIT_HIGHLIGHTS.recon,
        isCompetitive: true,
        time: '07:30 AM',
        route: 'USCL → Kibiko → Kimuka → USCL',
        accentColor: '#1a6b3a',
    },
    {
        id: 'corporate',
        title: 'Corporate Challenge',
        distance: '30 KM',
        subtitle: 'Team / Individual — Non-Competitive',
        description: 'A non-competitive ride for corporate teams and individuals. Showcase your corporate branding while supporting a great cause. Teams of up to 5 members, must include at least one lady.',
        image: CIRCUIT_HIGHLIGHTS.corporate,
        time: '08:30 AM',
        route: 'USCL → Galleria Mall → Langata Rd → Ebul Bul Station → USCL',
        accentColor: '#b45309',
    },
    {
        id: 'family',
        title: 'Family Fun Ride',
        distance: '5 KM',
        subtitle: 'Kids & Parents — Leisure',
        description: 'A safe and fun 5KM ride within the USCL stadium grounds. Sub-categories: Cubs (ages 4–8), Champs (ages 9–13), and Tigers (parents/guardians cycling with kids).',
        image: CIRCUIT_HIGHLIGHTS.family,
        time: '10:00 AM',
        route: 'Within USCL Stadium',
        accentColor: '#0e7490',
    },
];

const kitSteps = [
    {
        num: '01',
        title: 'Collection Dates',
        body: 'Event kits (bibs, jerseys, and race materials) will be available for collection 2–3 days before the event at the designated venue.',
    },
    {
        num: '02',
        title: 'What You Receive',
        body: 'Your kit includes your BIB number with colour code for your category, an official event jersey (based on your selected T-shirt size), and race-day instructions.',
    },
    {
        num: '03',
        title: 'Collection Location',
        body: 'Kits will be collected at the Ulinzi Sports Complex (USCL), Langata. Bring your registration confirmation and a valid ID for verification.',
    },
];

const Circuits = () => {
    // Fees come from the current event's price list; until it loads (or with none) the line says so.
    const [prices, setPrices] = useState<PricingCategory[] | null>(null);
    useEffect(() => {
        let live = true;
        publicApi.priceList().then(r => { if (live) setPrices(r.categories); }).catch(() => { if (live) setPrices([]); });
        return () => { live = false; };
    }, []);

    return (
        <>
            <div className="ci-page">
                <div className="ci-inner">

                    {/* ── Header ── */}
                    <div className="ci-header">
                        <div className="ci-label-row">
                            <div className="ci-label-line" />
                            <span className="ci-eyebrow">Race Categories</span>
                        </div>
                        <h1 className="ci-title">
                            The <span>Circuits.</span>
                        </h1>
                        <p className="ci-subtitle">
                            Four circuits for every level of rider. Choose your challenge and register today.
                        </p>
                    </div>

                    {/* ── Circuit cards ── */}
                    <div className="ci-cards">
                        {categories.map((cat) => (
                            <div key={cat.id} className="ci-card">
                                {/* Left accent bar */}
                                <div className="ci-card-accent" style={{ background: cat.accentColor }} />

                                {/* Image */}
                                <div className="ci-card-img">
                                    <img {...highlightImgProps(cat.image, '(min-width: 1024px) 40vw, 100vw')} loading="lazy" data-testid="circuit-card-img" />
                                    <div className="ci-card-img-overlay" />
                                    <div className="ci-card-img-badges">
                                        <span className="ci-distance-badge">
                                            {cat.distance}
                                        </span>
                                        {cat.isCompetitive && (
                                            <span className="ci-competitive-badge">
                                                <MdEmojiEvents />
                                                Competitive
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Body */}
                                <div className="ci-card-body">
                                    <div>
                                        <div className="ci-card-eyebrow">{cat.subtitle}</div>
                                        <div className="ci-card-title">{cat.title}</div>
                                        <p className="ci-card-desc">{cat.description}</p>
                                    </div>

                                    <div className="ci-meta-row">
                                        <div className="ci-meta-cell">
                                            <div className="ci-meta-label"><AiOutlineDollar />Fee</div>
                                            <div className="ci-meta-value">{prices === null ? '…' : priceLine(prices, cat.id) ?? 'To be announced'}</div>
                                        </div>
                                        <div className="ci-meta-cell">
                                            <div className="ci-meta-label"><AiOutlineClockCircle />Start Time</div>
                                            <div className="ci-meta-value">{cat.time}</div>
                                        </div>
                                        <div className="ci-meta-cell">
                                            <div className="ci-meta-label"><AiOutlineEnvironment />Route</div>
                                            <div className="ci-meta-value">{cat.route}</div>
                                        </div>
                                    </div>

                                    <Link to="/register" className="ci-register-btn">
                                        Register for {cat.title}
                                        <AiOutlineArrowRight />
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* ── Kit section ── */}
                    <div className="ci-kit">
                        <div className="ci-kit-header">
                            <div className="ci-label-row">
                                <div className="ci-label-line" />
                                <span className="ci-eyebrow">Pre-Event Information</span>
                            </div>
                            <div className="ci-kit-title">Kit & Number Collection</div>
                        </div>
                        <div className="ci-kit-grid">
                            {kitSteps.map(step => (
                                <div key={step.num} className="ci-kit-cell">
                                    <div className="ci-kit-num">{step.num}</div>
                                    <div className="ci-kit-step-title">{step.title}</div>
                                    <p className="ci-kit-step-body" dangerouslySetInnerHTML={{ __html: step.body.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                                </div>
                            ))}
                        </div>
                    </div>

                </div>
            </div>
        </>
    );
};

export default Circuits;