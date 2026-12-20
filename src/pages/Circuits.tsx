/** The 2027 Circuits page: one band per route, then kit collection. */
import { useEffect, useState } from 'react';
import { PAGES27, highlightImgProps, type CircuitId } from '../data/highlights';
import { useEdition } from '../hooks/useEdition';
import { Chip, Em, Eyebrow, Headline, MiniRoute, Section } from '../kit';
import { publicApi } from '../publicApi';
import type { PricingCategory } from '../types';
import { priceLine } from './circuitPrices';
import { ROUTES } from './home27/routes';
import { Register } from './home27/Sections';
import PageHero from './page27/PageHero';

/** What each route adds to the shared route data. Start times confirmed by the client, 20 December 2026. */
const MORE: Record<CircuitId, { starts: string; text: string; groups: string[]; team?: string }> = {
    blitz: {
        starts: '7:00 am', text: 'The long one, for strong riders. Prizes for the top three in each group.',
        groups: ['Vanguard, under 25', 'Airborne, 25–39', 'Commanders, 40–49', 'Veterans, 50+', 'Teams'],
        team: 'Teams need at least one woman.',
    },
    recon: {
        starts: '7:30 am', text: 'Half the distance, still a race. Prizes for the top three in each group.',
        groups: ['Men', 'Women', 'Teams'], team: 'Teams need at least one woman.',
    },
    corporate: {
        starts: '8:30 am', text: 'No race, no pressure. Bring your colleagues and your company colours.',
        groups: ['Individuals', 'Teams of up to 5'], team: 'Teams need at least one woman.',
    },
    family: {
        starts: '10:00 am', text: 'A safe ride inside the sports complex for children and parents.',
        groups: ['Cubs, 4–8', 'Champs, 9–13', 'Tigers, parents'],
    },
};

const KIT = [
    { title: 'When', text: 'Two to three days before ride day.' },
    { title: 'What you get', text: 'Your bib number, event jersey and ride-day instructions.' },
    { title: 'Where', text: "Ulinzi Sports Complex, Lang'ata. Bring your confirmation and ID." },
];

const Circuits = () => {
    const e = useEdition();
    // Fees come from the current event's price list; until it loads (or with none) the line says so.
    const [prices, setPrices] = useState<PricingCategory[] | null>(null);
    useEffect(() => {
        let live = true;
        publicApi.priceList().then(r => { if (live) setPrices(r.categories); }).catch(() => { if (live) setPrices([]); });
        return () => { live = false; };
    }, []);

    return (
        <>
            <PageHero
                photo={PAGES27.startLine}
                position="60% 55%"
                eyebrow="The circuits"
                title={<>Four routes, one <Em>start line</Em></>}
                lead="From a family ride to 120 km. Pick the one that suits you."
                tape={['120 km', '60 km', '30 km', '5 km']}
            />
            <div className="k-root h27-page">
                {ROUTES.map((r, i) => {
                    const m = MORE[r.id];
                    return (
                        <section key={r.id} id={r.id} aria-label={r.name} className={`p27-half ${i % 2 ? 'p27-half--flip k-dark' : ''}`}>
                            <img {...highlightImgProps(r.photo)} style={{ objectPosition: r.pos }} loading="lazy" decoding="async" data-testid="circuit-card-img" />
                            <div className="h27-stack">
                                <p className="p27-km"><b>{r.km}</b> km</p>
                                <MiniRoute d={r.d} label={`Route line for the ${r.name}`} />
                                <Headline size="card">{r.name}</Headline>
                                <p>{m.text} {m.team}</p>
                                <div className="h27-chips"><Chip>{r.kind}</Chip>{m.groups.map((g) => <Chip key={g}>{g}</Chip>)}</div>
                                <dl className="p27-facts">
                                    <div><dt>Starts</dt><dd>{m.starts}</dd></div>
                                    <div><dt>Fee</dt><dd>{prices === null ? '…' : priceLine(prices, r.id) ?? 'To be announced'}</dd></div>
                                    <div className="p27-wide"><dt>Route</dt><dd>{r.via}</dd></div>
                                </dl>
                            </div>
                        </section>
                    );
                })}

                <Section label="Kit collection">
                    <div className="k-wrap">
                        <div className="h27-head"><div className="h27-stack"><Eyebrow>{e.rideDay ? `Before ${e.rideDay}` : 'Before ride day'}</Eyebrow><Headline size="section">Collect your kit</Headline></div></div>
                        <ol className="p27-cards p27-cards--3">
                            {KIT.map((k, i) => <li key={k.title} className="k-card"><b>0{i + 1}</b><h3>{k.title}</h3><p>{k.text}</p></li>)}
                        </ol>
                    </div>
                </Section>

                <Register />
            </div>
        </>
    );
};

export default Circuits;
