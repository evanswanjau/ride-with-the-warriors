/**
 * Race results and raffle winners belong to the current ride only. Until that ride's list is in
 * the app (PAST_EDITION moves to its year), the page says when it comes; a past ride's is not shown.
 */
import type { ReactNode } from 'react';
import { PAST_EDITION } from '../../config/edition';
import { PAST27 } from '../../data/highlights';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { useEdition } from '../../hooks/useEdition';
import { Card, Em, Eyebrow, TagLink } from '../../kit';
import PageHero from './PageHero';

const COPY = {
    results: { photo: PAST27.results, position: '55% 40%', title: <>Race <Em>results</Em></>, what: 'Times and positions' },
    winners: { photo: PAST27.raffle, position: '100% 25%', title: <>Raffle <Em>winners</Em></>, what: 'The winning tickets' },
};

const AfterRide = ({ page, children }: { page: keyof typeof COPY; children: ReactNode }) => {
    const { event } = useCurrentEvent();
    const { shortName, rideDay } = useEdition();
    if (event?.year === PAST_EDITION.year) return <>{children}</>;
    const { photo, position, title, what } = COPY[page];
    return (
        <PageHero
            photo={photo}
            position={position}
            eyebrow={shortName ?? 'Next ride'}
            title={title}
            aside={(
                <Card edge>
                    {rideDay && <div><Eyebrow>Ride day</Eyebrow><p className="p27-date">{rideDay}</p></div>}
                    <p>{what} go up here after the ride.</p>
                    <TagLink to="/gallery" full>See ride photos</TagLink>
                </Card>
            )}
        />
    );
};

export default AfterRide;
