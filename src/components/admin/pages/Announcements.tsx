import { useRef, useState } from 'react';
import { LuEye, LuSend } from 'react-icons/lu';
import type { AdminEvent, AnnouncementItem, AnnouncementKind, AnnouncementList } from '../../../adminTypes';
import { canChange } from '../access';
import { adminApi } from '../api/adminApi';
import { useLoad, type Loaded } from '../hooks/useLoad';
import { Button } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import Facts from '../ui/Facts';
import { ErrorBanner } from '../ui/Feedback';
import { ChoiceField } from '../ui/Field';
import Window from '../ui/Window';
import { useAdminShell } from '../useAdminShell';
import { amounts, peopleWords, rideOver, thanksBlocked, whenWords } from './announcementWords';
import { ANNOUNCEMENT_YEAR } from './eventForm';

const NAMES: Record<AnnouncementItem['kind'], string> = { opening: 'Registration is open', fewPlaces: 'Few places left', thanks: 'Thank you' };

interface Props {
    event: AdminEvent;
    list: Loaded<AnnouncementList | null>;
}

/** The news of 2027: when each goes out or went, to how many, and how it reads. Only "thank you" is sent from here. */
export default function Announcements({ event, list }: Props) {
    const { admin, notify } = useAdminShell();
    const [open, setOpen] = useState<{ what: 'preview' | 'send'; kind: AnnouncementItem['kind'] } | null>(null);
    const close = () => setOpen(null);
    const canSend = canChange(admin, 'messages');

    return (
        <section className="ov-panel" aria-labelledby="ev-news">
            <div className="ov-head"><h2 id="ev-news">Announcements</h2><span>{event.announcementsOn ? 'Automatic announcements are on' : `Automatic announcements are off.${canChange(admin, 'events') && !rideOver(event.date, new Date()) ? ' Turn them on under Dates, prices and limits.' : ''}`}</span></div>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            {!list.data && !list.error && <p className="ov-none">Loading…</p>}
            {list.data && (
                <ul className="ev-news">
                    {list.data.items.map(item => {
                        const reason = item.kind === 'thanks' && !item.sentAt && canSend ? thanksBlocked(event, item) : null;
                        return (
                            <li key={item.kind}>
                                <div>
                                    <h3>{NAMES[item.kind]}</h3>
                                    <p>{whenWords(item.kind, item.sentAt, event)}</p>
                                    {[peopleWords(item, event), reason].map(line => line && <small key={line}>{line}</small>)}
                                </div>
                                <div className="cm-acts">
                                    <Button aria-label={`Preview: ${NAMES[item.kind]}`} onClick={() => setOpen({ what: 'preview', kind: item.kind })}><LuEye aria-hidden /> Preview</Button>
                                    {item.kind === 'thanks' && !item.sentAt && canSend && <Button kind="danger" aria-label="Send: Thank you" disabled={!!reason} onClick={() => setOpen({ what: 'send', kind: item.kind })}><LuSend aria-hidden /> Send</Button>}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
            {open?.what === 'preview' && <PreviewWindow kind={open.kind} onClose={close} />}
            {open?.what === 'send' && <SendWindow event={event} onClose={close} onTried={list.reload} onDone={message => { close(); notify(message); }} />}
        </section>
    );
}

/** Links in the email go nowhere here: they are examples. */
const withoutLinks = (html: string) => html.replace(/<head[^>]*>/i, head => `${head}<base target="_blank">`);

/** One announcement as Jane would get it. "Few places left" has two versions. */
function PreviewWindow({ kind, onClose }: { kind: AnnouncementItem['kind']; onClose: () => void }) {
    const [shown, setShown] = useState<AnnouncementKind>(kind);
    const preview = useLoad(() => adminApi.announcements.preview(shown, ANNOUNCEMENT_YEAR).then(p => ({ ...p, kind: shown })), shown, 'The preview could not be loaded');
    // Never the other version's text while the new one loads.
    const data = preview.data?.kind === shown ? preview.data : null;
    return (
        <Window title={`Preview: ${NAMES[kind]}`} sub="Nothing is sent. The name Jane and the links are examples." onClose={onClose}>
            <div className="ev-preview">
                {kind === 'fewPlaces' && (
                    <>
                        <ChoiceField label="Version" value={shown} options={[['fewPlaces', 'Few places left'], ['lastWeek', 'One week left']]} onChange={v => setShown(v as AnnouncementKind)} />
                        <p className="cm-note">{shown === 'fewPlaces' ? 'Goes out at 80% of the rider limit.' : 'Goes out 7 days before closing.'} Only one of the two goes out, whichever comes first.</p>
                    </>
                )}
                {preview.error && <ErrorBanner message={preview.error} onAction={preview.reload} />}
                {!data && !preview.error && <p className="ov-none">Loading…</p>}
                {data && (
                    <>
                        <Facts facts={[['Subject', data.subject], ['SMS', data.sms]]} />
                        {/* An empty sandbox: no scripts, no forms, and no link can open. */}
                        <iframe title="The email" sandbox="" srcDoc={withoutLinks(data.html)} />
                    </>
                )}
            </div>
            <div className="ui-win-end"><Button kind="quiet" onClick={onClose}>Close</Button></div>
        </Window>
    );
}

/** Asks before "thank you" goes to real people, with numbers counted when it opens. */
function SendWindow({ event, onClose, onTried, onDone }: { event: AdminEvent; onClose: () => void; onTried: () => void; onDone: (message: string) => void }) {
    const fresh = useLoad(() => adminApi.announcements.list(ANNOUNCEMENT_YEAR), '', 'The people could not be counted');
    /** What the server answered. */
    const queued = useRef('');
    const item = fresh.data?.items.find(i => i.kind === 'thanks');
    const stop = item && (item.sentAt ? '“Thank you” has already been sent.' : thanksBlocked(event, item));

    if (!item || stop) {
        return (
            <Window small title="Send “Thank you”?" onClose={onClose}>
                {fresh.error ? <ErrorBanner message={fresh.error} onAction={fresh.reload} /> : <p className="ov-none">{stop || 'Counting the people…'}</p>}
                <div className="ui-win-end"><Button kind="quiet" onClick={onClose}>Close</Button></div>
            </Window>
        );
    }
    const send = async () => {
        try {
            const { emails, sms } = await adminApi.announcements.sendThanks(ANNOUNCEMENT_YEAR);
            queued.current = amounts(emails, sms);
        } finally {
            // Also after a failure: another admin may have sent it.
            onTried();
        }
    };
    return (
        <ConfirmWindow
            danger
            title="Send “Thank you”?"
            body={<><b>Check that the results and photos are on the website first.</b> It goes to the riders who have a place. It cannot be stopped or sent again. Messages only go out between 08:00 and 19:00: at night they wait until 08:00.</>}
            facts={[['Emails', item.emails.toLocaleString()], ['SMS', item.sms.toLocaleString()]]}
            confirmLabel="Send “Thank you”"
            keepLabel="Not yet"
            onConfirm={send}
            onDone={() => onDone(`“Thank you” is queued: ${queued.current}.`)}
            onClose={onClose}
        />
    );
}
