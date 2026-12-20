/** The last finished ride on one page: the day, the car winner, photos and routes, then the next ride. */
import Countdown from '../components/common/Countdown';
import RecapPhotos from '../components/common/RecapPhotos';
import { heroCta } from '../config/cta';
import { ARCHIVE, PAST_EDITION } from '../config/edition';
import { PAST27 } from '../data/highlights';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { useEdition } from '../hooks/useEdition';
import { Em, Eyebrow, Headline, Section, TagLink, TextLink } from '../kit';
import { GrandPrize } from './page27/past';
import PageHero from './page27/PageHero';

const CIRCUITS = [
    { name: 'Blitz', km: '120', type: 'Competitive' },
    { name: 'Recon', km: '60', type: 'Competitive' },
    { name: 'Corporate', km: '30', type: 'Non-competitive' },
    { name: 'Family Fun', km: '5', type: 'Leisure' },
];

const Recap2026Page = () => {
    const cta = heroCta(useCurrentEvent());
    const next = useEdition();

    return (
        <>
            <PageHero
                photo={PAST27.recap}
                position="50% 40%"
                eyebrow="Past rides"
                title={<>{PAST_EDITION.year} <Em>highlights</Em></>}
                lead="Riders, soldiers and families, together for a day at Ulinzi Sports Complex."
                tape={[PAST_EDITION.dateLabel, `${PAST_EDITION.ordinal} edition`]}
            />
            <div className="k-root h27-page">
                <Section label="The day">
                    <div className="k-wrap">
                        <div className="h27-head">
                            <div className="h27-stack p27-narrow">
                                <Eyebrow>Why we rode</Eyebrow>
                                <Headline size="section">For the widows of our fallen heroes</Headline>
                            </div>
                            <dl className="h27-nums">
                                <div><dt>Riders</dt><dd>{PAST_EDITION.riders}</dd></div>
                                <div><dt>Participants</dt><dd>{PAST_EDITION.participants}</dd></div>
                            </dl>
                        </div>
                        <RecapPhotos count={8} />
                        <div className="p27-after"><TagLink to={ARCHIVE.photos}>See all {PAST_EDITION.year} photos</TagLink></div>
                    </div>
                </Section>

                <GrandPrize item={PAST_EDITION.carPrize} ticket={PAST_EDITION.carTicket} winner={PAST_EDITION.carWinner}>
                    <p>The {next.year ?? 'next'} raffle opens with registration.</p>
                    <p><TextLink to="/raffle-winners">All raffle winners</TextLink></p>
                </GrandPrize>

                <Section label="Race results">
                    <div className="k-wrap">
                        <div className="h27-head">
                            <div className="h27-stack"><Eyebrow>Four circuits</Eyebrow><Headline size="section">Race results</Headline></div>
                            <TagLink to="/results" variant="outline">See the results</TagLink>
                        </div>
                        <ul className="p27-cards p27-circuits">
                            {CIRCUITS.map((c) => (
                                <li key={c.name} className="k-card"><p className="h27-km"><b>{c.km}</b> km</p><h3>{c.name}</h3><p className="h27-via">{c.type}</p></li>
                            ))}
                        </ul>
                    </div>
                </Section>

                <Section tone="dark" className="p27-next" label="The next ride">
                    <div className="k-wrap h27-split">
                        <div className="h27-stack">
                            <Eyebrow>{next.year ? `Coming back in ${next.year}?` : 'Coming back?'}</Eyebrow>
                            <Headline size="section">{next.rideDay ?? 'Date to be announced'}</Headline>
                            {next.venue && <p>{next.venue}</p>}
                            <div className="p27-go p27-go--row">
                                <TagLink to={cta.to} variant="gold">{cta.label}</TagLink>
                                <TextLink to="/feedback">Give feedback</TextLink>
                            </div>
                        </div>
                        <Countdown />
                    </div>
                </Section>
            </div>
        </>
    );
};

export default Recap2026Page;
