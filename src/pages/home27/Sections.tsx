/** The 2027 Home page below the hero, in page order. Layout from docs/redesign-2027/mockups/home27.mjs. */
import { Link } from 'react-router-dom';
import dedsilva from '../../assets/logos/web/dedsilva.webp';
import equity from '../../assets/logos/web/equity.webp';
import gigamsys from '../../assets/logos/web/gigamsys.webp';
import isuzu from '../../assets/logos/web/isuzu.webp';
import kdf from '../../assets/logos/web/kdf.webp';
import stanfajoy from '../../assets/logos/web/stanfajoy.webp';
import wld from '../../assets/logos/web/wld.webp';
import fdsa from '../../assets/logos/fdsa-logo.png';
import { heroCta } from '../../config/cta';
import { PAST_EDITION } from '../../config/edition';
import { isOn } from '../../config/features';
import { HOME27, highlightImgProps } from '../../data/highlights';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { useEdition } from '../../hooks/useEdition';
import { BibCard, Card, Chip, Contours, Eyebrow, GiantType, Headline, MiniRoute, Photo, PhotoStrip, Section, TagLink, TextLink } from '../../kit';
import './home27.css';

/** "10 February YYYY" as "10 Feb". */
const short = (label: string) => label.replace(/^(\d+ \w{3})\w* \d+$/, '$1');

export function KeyDates() {
    const e = useEdition();
    const cap = e.riderCap?.toLocaleString('en-US');
    const steps = [
        e.registration === 'upcoming' && { when: 'Now', what: 'Pre-register.', more: 'Be first to know.' },
        e.opensLabel && { when: short(e.opensLabel), what: 'Registration opens.', more: '00:00 EAT.' },
        e.closesLabel && { when: short(e.closesLabel), what: 'Closes.', more: cap ? `Or at ${cap} riders.` : 'Or when full.' },
        e.rideDayShort && { when: short(e.rideDayShort), what: 'Ride day.', more: 'Ulinzi Sports Complex.' },
    ].filter((s) => !!s);
    return (
        <section className="k-dark h27-dates" aria-label="Key dates">
            <ol className="k-wrap" data-testid="key-dates">
                {steps.map((s) => (
                    <li key={s.what}>
                        <b>{s.when}</b>
                        <span><strong>{s.what}</strong> {s.more}</span>
                    </li>
                ))}
            </ol>
        </section>
    );
}

export function Why() {
    const { year, shortName } = useEdition();
    return (
        <section className="h27-why">
            <GiantType text="The warrior within · " seconds={80} />
            <div className="h27-why__in">
                <img {...highlightImgProps(HOME27.why, '(min-width: 1024px) 50vw, 100vw')} loading="lazy" decoding="async" />
                <div className="h27-stack">
                    <Eyebrow>Why we ride{year ? ` in ${year}` : ''}</Eyebrow>
                    <Headline size="section">Asking for help is strength</Headline>
                    <p>{shortName ?? 'This event'} rides for soldiers' mental health: serving personnel, veterans and their families.</p>
                    <div className="h27-chips"><Chip>Awareness</Chip><Chip>Less stigma</Chip><Chip>One road</Chip></div>
                    <div><TagLink to="/about" variant="outline">Read the story</TagLink></div>
                </div>
            </div>
        </section>
    );
}

const ROUTES = [
    { photo: HOME27.blitz, pos: '50% 22%', km: '120', name: 'Blitz Circuit', kind: 'Competitive', via: 'Ulinzi · Kibiko · Kimuka · Enkang Sidai · back', d: 'M10 44 L44 34 L70 40 L104 16 L138 26 L172 8 L210 18' },
    { photo: HOME27.recon, pos: '50% 12%', km: '60', name: 'Recon Circuit', kind: 'Competitive', via: 'Ulinzi · Kibiko · Kimuka · back', d: 'M10 44 L50 36 L84 40 L120 22 L160 28 L210 14' },
    { photo: HOME27.corporate, pos: '50% 20%', km: '30', name: 'Corporate Challenge', kind: 'Non-competitive', via: "Ulinzi · Galleria · Lang'ata Road · Ebul Bul · back", d: 'M10 44 L60 40 L100 42 L150 32 L210 34' },
    { photo: HOME27.family, pos: '50% 40%', km: '5', name: 'Family Fun Ride', kind: 'Leisure', via: 'Inside Ulinzi Sports Complex', d: 'M10 44 C60 6 160 6 210 44' },
];

export function Routes() {
    return (
        <Section tone="dark" className="h27-routes" label="The four routes">
            <GiantType text="120 · 60 · 30 · 5 · " seconds={70} className="h27-low" />
            <div className="k-wrap">
                <div className="h27-head">
                    <div className="h27-stack"><Eyebrow>Four routes, one start line</Eyebrow><Headline size="section">Pick your distance</Headline></div>
                    <TextLink to="/circuits">View all categories</TextLink>
                </div>
                <div className="h27-cards h27-swipe">
                    {ROUTES.map((r) => (
                        <Card key={r.name} as="article" photo={<Photo photo={r.photo} ratio="27 / 17" position={r.pos} sizes="290px" />}>
                            <p className="h27-km"><b>{r.km}</b> km</p>
                            <MiniRoute d={r.d} label={`Route line for the ${r.name}`} />
                            <h3>{r.name}</h3>
                            <div><Chip>{r.kind}</Chip></div>
                            <p className="h27-via">{r.via}</p>
                            <p className="h27-more"><TextLink to="/circuits" aria-label={`Learn more about the ${r.name}`}>Learn more</TextLink></p>
                        </Card>
                    ))}
                </div>
                <p className="h27-note">Riding with a disability? <TextLink to="/contact">Tell us what you need.</TextLink></p>
            </div>
        </Section>
    );
}

const NEW = ['Saved riders', 'Family entry', 'Team split pay', 'Pay-later link', 'Your rider account', 'Military ride free'];
const STEPS = ['Pick a route', 'Add riders', 'Pay by M-Pesa'];

export function HowItWorks() {
    const { year } = useEdition();
    return (
        <Section className="h27-how" label="How to register">
            <Contours lines={5} step={80} />
            <div className="k-wrap h27-split">
                <div className="h27-stack">
                    <Eyebrow>New{year ? ` for ${year}` : ''}</Eyebrow>
                    <Headline size="section">Your number in three minutes</Headline>
                    <div className="h27-chips">{NEW.map((t) => <Chip key={t}>{t}</Chip>)}</div>
                </div>
                <ol className="h27-steps">
                    {STEPS.map((t, i) => <li key={t} className="k-card"><b>0{i + 1}</b><strong>{t}</strong></li>)}
                </ol>
            </div>
        </Section>
    );
}

export const Strip = () => <div className="h27-strip"><PhotoStrip photos={HOME27.strip} tile={{ w: 330, h: 410 }} /></div>;

export function RideDay() {
    const { rideDay, venue } = useEdition();
    return (
        <section className="h27-day" aria-label="Ride day">
            <img {...highlightImgProps(HOME27.day, '100vw')} loading="lazy" decoding="async" />
            <div className="h27-day__in">
                <Card edge className="h27-stack">
                    <Eyebrow>Ride day</Eyebrow>
                    <Headline size="card">{rideDay ?? 'Date to be announced'}</Headline>
                    {venue && <p><strong>{venue}</strong></p>}
                </Card>
                <div className="h27-plans">
                    {['Mental Health Village', 'Warrior Wellness Talks'].map((t) => <Card key={t}><Chip>Planned</Chip><h3>{t}</h3></Card>)}
                </div>
            </div>
        </section>
    );
}

const QUOTES = [
    { text: 'The organisation was flawless. Seeing active-duty soldiers and civilians riding together was genuinely moving.', name: 'Sarah Kamau', ride: 'Recon Circuit, 60 km' },
    { text: 'Never thought I would ride alongside soldiers. By kilometre 20 we were just riders, all chasing the same goal.', name: 'Linet Chebet', ride: 'Corporate Challenge, 30 km' },
    { text: 'As a paratrooper, this event sits close to the heart. The camaraderie on that course is something you only understand by being there.', name: 'Peter Njoroge', ride: 'Blitz Circuit, 120 km' },
];

export function Riders() {
    return (
        <Section className="h27-riders" label="What riders say">
            <div className="k-wrap">
                <div className="h27-head">
                    <div className="h27-stack"><Eyebrow>Riders on the ride</Eyebrow><Headline size="section">By kilometre 20 we were just riders</Headline></div>
                    <dl className="h27-nums">
                        <div><dt>Riders at the last ride</dt><dd>{PAST_EDITION.riders}</dd></div>
                        <div><dt>People on the day</dt><dd>{PAST_EDITION.participants}</dd></div>
                    </dl>
                </div>
                <div className="h27-quotes h27-swipe">
                    {QUOTES.map((q) => (
                        <figure key={q.name} className="k-card">
                            <blockquote>{q.text}</blockquote>
                            <figcaption><strong>{q.name}</strong><span>{q.ride}</span></figcaption>
                        </figure>
                    ))}
                </div>
            </div>
        </Section>
    );
}

const PARTNERS = [
    { src: kdf, name: 'Kenya Defence Forces' }, { src: isuzu, name: 'Isuzu' }, { src: equity, name: 'Equity' }, { src: gigamsys, name: 'Gigamsys' },
    { src: dedsilva, name: 'Dedsilva International' }, { src: stanfajoy, name: 'Stanfajoy' }, { src: wld, name: 'White Lounge and Decor Events' },
];

export function Give() {
    const { raffle } = useCurrentEvent();
    const { year } = useEdition();
    return (
        <Section className="h27-give" label="Support the ride">
            <div className="k-wrap">
                <div className="h27-pair">
                    {isOn('donate') && (
                        <Card className="h27-stack"><Eyebrow>Not riding?</Eyebrow><Headline size="card">Give to the ride</Headline><div><TagLink to="/donate" variant="outline">Donate</TagLink></div></Card>
                    )}
                    <Card className="h27-stack">
                        <Eyebrow>{year ? `${year} raffle` : 'Raffle'}</Eyebrow><Headline size="card">One ticket, one chance</Headline>
                        <div><TagLink to="/raffle/step/1" variant="outline">{raffle === 'open' ? 'Buy a ticket' : 'See the raffle'}</TagLink></div>
                    </Card>
                </div>
                <Card className="h27-fdsa">
                    <img src={fdsa} alt="" width={110} height={106} loading="lazy" decoding="async" />
                    <div><Eyebrow>Official safety partner</Eyebrow><h3>Flying Doctors Society of Africa</h3><p>Air rescue cover for riders. We recommend it.</p></div>
                    <a className="k-tag k-tag--line" href="https://forms.office.com/r/HUT4VV2juN" target="_blank" rel="noopener noreferrer">Enrol now</a>
                </Card>
                <div className="h27-head h27-partners"><Eyebrow>Our sponsors and partners</Eyebrow><TextLink to="/contact">Become a partner</TextLink></div>
                <ul className="h27-logos">
                    {PARTNERS.map((p) => <li key={p.name}><img src={p.src} alt={p.name} loading="lazy" decoding="async" /></li>)}
                </ul>
            </div>
        </Section>
    );
}

export function Register() {
    const cta = heroCta(useCurrentEvent());
    const e = useEdition();
    return (
        <Section tone="dark" className="h27-reg" label="Register">
            <GiantType text="Ride for the warrior within · " seconds={50} className="h27-low" />
            <div className="k-wrap h27-split">
                <div className="h27-stack">
                    {e.riderCap && <Eyebrow>{e.riderCap.toLocaleString('en-US')} places</Eyebrow>}
                    <Headline size="hero">Your number is waiting</Headline>
                    <div className="h27-reg__go">
                        <TagLink to={cta.to} variant="gold">{cta.label}</TagLink>
                        {e.registration === 'upcoming' && e.opensLabel && <span>Opens {short(e.opensLabel)}</span>}
                    </div>
                </div>
                <Link to={cta.to} aria-hidden="true" tabIndex={-1}><BibCard number="????" top={`${e.shortName ?? 'RWTW'} · RIDER`} caption="YOUR BIB GOES HERE" /></Link>
            </div>
        </Section>
    );
}
