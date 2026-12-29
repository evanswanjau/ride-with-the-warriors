/**
 * /unsubscribe/<id>: the link in a news message. No login. Opening it changes nothing (mail
 * scanners open every link): only a button press does. It never says "unsubscribed" unless
 * the server said so.
 */
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Em, TagButton, TextLink } from '../kit';
import { PublicApiError, unsubscribeApi, type Unsubscribe } from '../publicApi';
import { Frame27 } from '../register/Frame27';
import { ErrorNote } from '../register/ui';

const HELP_EMAIL = 'ridesupport@airbornefraternity.org';
const TRY_AGAIN = 'Something went wrong. Please try again.';

const isUnknownLink = (e: unknown) => e instanceof PublicApiError && e.code === 'UNSUBSCRIBE_LINK_NOT_FOUND';

/** The no-network and too-many-presses messages are written for readers; other server errors are not. */
const problem = (e: unknown) => (e instanceof PublicApiError && (e.status === 0 || e.status === 429) ? e.message : TRY_AGAIN);

function Unsubscribing({ id }: { id: string }) {
    const [link, setLink] = useState<Unsubscribe | null>(null);
    const [unknown, setUnknown] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const title = useRef<HTMLSpanElement>(null);
    const pressed = useRef(false);

    useEffect(() => {
        let live = true;
        unsubscribeApi.get(id)
            .then(r => {
                if (!live) return;
                // Anything else is not the server's answer (e.g. a web page in its place).
                if (typeof r.optedOut === 'boolean') setLink(r);
                else setError(TRY_AGAIN);
            })
            .catch((e: unknown) => {
                if (!live) return;
                if (isUnknownLink(e)) setUnknown(true);
                else setError(problem(e));
            });
        return () => { live = false; };
    }, [id, attempt]);

    // After a press the heading changes: move to it, so it is read out.
    const stopped = link?.optedOut;
    useEffect(() => { if (pressed.current) title.current?.focus(); }, [stopped, unknown]);

    const set = async (optedOut: boolean) => {
        pressed.current = true;
        setBusy(true);
        setError('');
        try {
            const r = await (optedOut ? unsubscribeApi.stop(id) : unsubscribeApi.restart(id));
            if (r.optedOut !== optedOut) setError(TRY_AGAIN);
            else setLink(l => l && { ...l, optedOut });
        } catch (e) {
            if (isUnknownLink(e)) setUnknown(true);
            else setError(problem(e));
        } finally {
            setBusy(false);
        }
    };

    const retry = () => {
        setError('');
        setAttempt(a => a + 1);
    };

    let heading = <>Unsubscribe</>;
    if (link && !unknown) heading = link.optedOut ? <>You are <Em>unsubscribed</Em></> : <>Stop our <Em>news?</Em></>;

    let body;
    if (unknown) {
        body = (
            <Card className="r27-card">
                <p className="r27-text" role="status">
                    This link does not work. Email <TextLink to={`mailto:${HELP_EMAIL}`}>{HELP_EMAIL}</TextLink> and we will take you off the list.
                </p>
            </Card>
        );
    } else if (link) {
        body = (
            <Card className="r27-card">
                <p className="r27-text">
                    We will no longer send news to {link.contact}.
                    {!link.optedOut && ' If you enter a ride, you still get messages about your entry.'}
                </p>
                <div>
                    <TagButton variant={link.optedOut ? 'outline' : 'main'} waiting={busy} onClick={() => void set(!link.optedOut)}>
                        {link.optedOut ? 'Undo' : 'Unsubscribe'}
                    </TagButton>
                </div>
            </Card>
        );
    } else if (error) {
        body = <div><TagButton onClick={retry}>Try again</TagButton></div>;
    } else {
        body = <p role="status">Loading…</p>;
    }

    return (
        <Frame27 eyebrow="News messages" title={<span ref={title} tabIndex={-1}>{heading}</span>}>
            <ErrorNote message={error} />
            {body}
        </Frame27>
    );
}

const UnsubscribePage = () => {
    const { id = '' } = useParams();
    return <Unsubscribing key={id} id={id} />;
};

export default UnsubscribePage;
