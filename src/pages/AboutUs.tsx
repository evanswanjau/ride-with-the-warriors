/** The 2027 About page: who rides, the theme, what the ride stands for, its history and going green. */
import { PAGES27, highlightImgProps } from '../data/highlights';
import { useEdition } from '../hooks/useEdition';
import { Em, Eyebrow, GiantType, Headline, Section, TagLink } from '../kit';
import { cldImgProps, siteImage } from '../utils/cloudinary';
import { Register } from './home27/Sections';
import PageHero from './page27/PageHero';

const VALUES = [
    { title: 'Friendship', text: 'Soldiers, civilians and visitors meet on the same road.' },
    { title: 'Health', text: 'Cycling keeps body and mind active, for soldiers and their families.' },
    { title: 'Community', text: 'Families, companies and first-time riders all have a place.' },
    { title: 'Fair play', text: 'Clear rules and discipline, as you would expect from the KDF.' },
];

const AboutUs = () => {
    const e = useEdition();
    return (
        <>
            <PageHero
                photo={PAGES27.paratroopers}
                position="40% 12%"
                eyebrow="About the ride"
                title={<>From the barracks to the <Em>open road</Em></>}
                lead="A cycling event that brings soldiers and civilians together."
                tape={['KDF Airborne Fraternity', e.ordinal && `${e.ordinal} edition`, e.rideDay]}
            />
            <div className="k-root h27-page">
                <section className="p27-half" aria-label="Who we are">
                    <img {...highlightImgProps(PAGES27.together)} loading="lazy" decoding="async" data-testid="about-highlight-img" />
                    <div className="h27-stack">
                        <Eyebrow>Who we are</Eyebrow>
                        <Headline size="section">Side by side</Headline>
                        <p>Ride With The Warriors is run by the KDF Airborne Fraternity. Soldiers, families, companies and weekend riders all leave from one start line.</p>
                        <div><TagLink to="/circuits" variant="outline">See the routes</TagLink></div>
                    </div>
                </section>

                <Section tone="dark" className="p27-theme" label="The theme">
                    <GiantType text="The warrior within · " seconds={80} className="h27-low" />
                    <div className="k-wrap h27-split">
                        <div className="h27-stack">
                            <Eyebrow>{e.year ? `The ${e.year} theme` : 'The theme'}</Eyebrow>
                            <Headline size="section">Asking for help is <Em>strength</Em></Headline>
                            <p>We ride to raise awareness of soldiers' mental health: serving personnel, veterans and their families.</p>
                            <p>Money raised by the ride supports soldiers' mental health.</p>
                        </div>
                        <dl className="p27-nums">
                            <div><dt>Routes</dt><dd>4</dd></div>
                            <div><dt>Longest route</dt><dd>120 km</dd></div>
                            {e.riderCap && <div><dt>Places</dt><dd>{e.riderCap.toLocaleString('en-US')}</dd></div>}
                            {e.ordinal && <div><dt>Edition</dt><dd>{e.ordinal}</dd></div>}
                        </dl>
                    </div>
                </Section>

                <Section label="What we stand for">
                    <div className="k-wrap">
                        <div className="h27-head"><div className="h27-stack"><Eyebrow>Our values</Eyebrow><Headline size="section">What we stand for</Headline></div></div>
                        <ol className="p27-cards">
                            {VALUES.map((v, i) => <li key={v.title} className="k-card"><b>0{i + 1}</b><h3>{v.title}</h3><p>{v.text}</p></li>)}
                        </ol>
                    </div>
                </Section>

                <section className="p27-half p27-half--flip k-dark" aria-label="Our history">
                    <img {...highlightImgProps(PAGES27.history)} loading="lazy" decoding="async" data-testid="about-highlight-img" />
                    <div className="h27-stack">
                        <Eyebrow>Our history</Eyebrow>
                        <Headline size="section">It began with an anniversary</Headline>
                        <p>The first ride was part of the build-up to 60 years of the Airborne.{e.ordinal && ` This is the ${e.ordinal} edition.`}</p>
                    </div>
                </section>

                <section id="going-green" className="p27-half" aria-label="Going green">
                    <img {...cldImgProps(siteImage('going-green'), 800)} sizes="(min-width: 1024px) 50vw, 100vw" loading="lazy" decoding="async" alt="Going green" />
                    <div className="h27-stack">
                        <Eyebrow>Going green</Eyebrow>
                        <Headline size="section">Two wheels, cleaner air</Headline>
                        <p>Cycling cuts fumes, eases traffic and costs little. The more of us who ride, the better for everyone.</p>
                    </div>
                </section>

                <Register />
            </div>
        </>
    );
};

export default AboutUs;
