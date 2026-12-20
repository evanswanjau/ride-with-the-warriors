import { useEffect, useState } from 'react';
import Layout from '../components/layout/Layout';
import { PAGES27 } from '../data/highlights';
import { refreshCurrentEvent } from '../hooks/useCurrentEvent';
import { Card, Em, TagButton, TextLink } from '../kit';
import { loadFailedCopy, retryDelaySeconds, type GatedFlow } from './eventStateCopy';
import PageHero from './page27/PageHero';

/**
 * The register or raffle page when the event could not be loaded (the server is down, or the
 * rider is offline). It tries again by itself, and on the button; once the event loads the
 * gate shows the right page in its place.
 */
const LoadFailedPage = ({ what }: { what: GatedFlow }) => {
    const copy = loadFailedCopy(what);
    const [attempt, setAttempt] = useState(0);
    const [trying, setTrying] = useState(false);

    const tryAgain = () => {
        setTrying(true);
        void refreshCurrentEvent().finally(() => {
            setTrying(false);
            setAttempt(a => a + 1);
        });
    };

    useEffect(() => {
        const timer = window.setTimeout(() => {
            void refreshCurrentEvent().finally(() => setAttempt(a => a + 1));
        }, retryDelaySeconds(attempt) * 1000);
        return () => window.clearTimeout(timer);
    }, [attempt]);

    return (
        <Layout isFullWidth>
            <div data-testid={`${what}-error`}>
                <PageHero
                    photo={PAGES27.valley}
                    position="50% 60%"
                    eyebrow={copy.eyebrow}
                    title={<>{copy.heading[0]} <Em>{copy.heading[1]}</Em></>}
                    aside={(
                        <Card edge>
                            {copy.lines.map(line => <p key={line} role="alert">{line}</p>)}
                            <TagButton full variant="main" waiting={trying} onClick={tryAgain}>{trying ? 'Trying…' : 'Try Again'}</TagButton>
                            <p>Questions? <TextLink to="/contact">Contact us</TextLink></p>
                        </Card>
                    )}
                />
            </div>
        </Layout>
    );
};

export default LoadFailedPage;
