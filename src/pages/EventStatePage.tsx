import Layout from '../components/layout/Layout';
import { PAGES27 } from '../data/highlights';
import { Card, Em, Eyebrow, TagLink, TextLink } from '../kit';
import type { LifecycleState, PublicEvent } from '../publicApi';
import { dayLabel, rideDayLabel } from '../utils/eventDates';
import { stateCopy, type GatedFlow } from './eventStateCopy';
import PageHero from './page27/PageHero';

/** The one date that matters now: opening day, then ride day, then nothing. */
function bigDate(what: GatedFlow, state: LifecycleState, event: PublicEvent | null) {
    if (state === 'upcoming') return { label: 'Opens', day: dayLabel((what === 'registration' ? event?.registrationOpensAt : event?.raffleOpensAt) ?? null) };
    if (state === 'closed') return { label: 'Ride day', day: rideDayLabel(event?.date ?? null, false) };
    return { label: '', day: null };
}

/** The register or raffle page while it is not open: upcoming, closed or finished. */
const EventStatePage = ({ what, state, event }: { what: GatedFlow; state: Exclude<LifecycleState, 'open'>; event: PublicEvent | null }) => {
    const copy = stateCopy(what, state, event);
    const { label, day } = bigDate(what, state, event);
    return (
        <Layout isFullWidth look27>
            <div data-testid={`${what}-${state}`}>
                <PageHero
                    photo={PAGES27.valley}
                    position="50% 60%"
                    eyebrow={copy.eyebrow}
                    title={<>{copy.heading[0]} <Em>{copy.heading[1]}</Em></>}
                    aside={(
                        <Card edge>
                            {day && <div><Eyebrow>{label}</Eyebrow><p className="p27-date">{day}</p></div>}
                            {copy.lines.map((line) => <p key={line}>{line}</p>)}
                            {copy.actions.map((a, i) => <TagLink key={a.to} to={a.to} full variant={i === 0 ? 'main' : 'outline'}>{a.label}</TagLink>)}
                            <p>Questions? <TextLink to="/contact">Contact us</TextLink></p>
                        </Card>
                    )}
                />
            </div>
        </Layout>
    );
};

export default EventStatePage;
