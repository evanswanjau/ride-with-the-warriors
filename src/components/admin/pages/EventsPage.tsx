import { useState } from 'react';
import type { IconType } from 'react-icons';
import { LuCalendarPlus, LuEye, LuLock, LuLockOpen, LuMessageSquareText, LuPencil, LuTicket, LuUsers } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import type { AdminEvent, EventWindow, LifecycleState } from '../../../adminTypes';
import { can } from '../access';
import { adminApi } from '../api/adminApi';
import { useLoad } from '../hooks/useLoad';
import { inYear } from '../links';
import { hasRole } from '../roles';
import BackLink from '../ui/BackLink';
import { Button, IconButton } from '../ui/Button';
import ConfirmWindow from '../ui/ConfirmWindow';
import Facts, { type Fact } from '../ui/Facts';
import { ErrorBanner } from '../ui/Feedback';
import { dayTime, formatDay, kes } from '../ui/format';
import PageHeader from '../ui/PageHeader';
import Window from '../ui/Window';
import { useAdminShell } from '../useAdminShell';
import { closeWords, openWords, sentOf, type Sent } from './announcementWords';
import Announcements from './Announcements';
import EventEditor from './EventEditor';
import { ANNOUNCEMENT_YEAR, eventFacts, isOpen } from './eventForm';
import ReadyList from './ReadyList';
import Link from '../ui/Link';

const WORDS: Record<LifecycleState, string> = { upcoming: 'Not open yet', open: 'Open', closed: 'Closed', finished: 'Finished' };

interface Part {
    what: EventWindow;
    label: string;
    /** In a sentence. */
    name: string;
    icon: IconType;
    /** The page with what comes in. */
    page: string;
    see: string;
    /** What happens on the website when it opens and closes. */
    opens: string;
    closes: string;
}
const PARTS: Part[] = [
    { what: 'registration', label: 'Registration', name: 'registration', icon: LuUsers, page: 'registrations', see: 'See the riders', opens: 'People can register and pay on the website straight away.', closes: 'The website stops taking entries straight away. Entries already made stay as they are.' },
    { what: 'raffle', label: 'Raffle', name: 'the raffle', icon: LuTicket, page: 'raffle', see: 'See the tickets', opens: 'Tickets go on sale on the website straight away.', closes: 'Tickets are no longer sold on the website, straight away. Tickets already bought stay as they are.' },
    { what: 'feedback', label: 'Feedback', name: 'feedback', icon: LuMessageSquareText, page: 'feedback', see: 'See the answers', opens: 'People can fill in the feedback form straight away.', closes: 'The feedback form closes straight away. Answers already given are kept.' },
];

const timesOf = (e: AdminEvent, what: EventWindow) => ({
    registration: [e.registrationOpensAt, e.registrationClosesAt],
    raffle: [e.raffleOpensAt, e.raffleClosesAt],
    feedback: [e.feedbackOpensAt, e.feedbackClosesAt],
})[what];

function stateWord(e: AdminEvent, what: EventWindow): string {
    if (isOpen(e, what)) return 'Open';
    const state = what === 'registration' ? e.registrationState : what === 'raffle' ? e.raffleState : undefined;
    return state && state !== 'open' ? WORDS[state] : 'Closed';
}

/** The next thing that happens by itself, or the last that did. */
function whenLine(e: AdminEvent, what: EventWindow): string {
    const [opens, closes] = timesOf(e, what);
    if (isOpen(e, what)) return closes ? `Closes ${dayTime(closes)}` : 'Stays open until you close it';
    if (closes && new Date(closes) <= new Date()) return `Closed ${dayTime(closes)}`;
    return opens && new Date(opens) > new Date() ? `Opens ${dayTime(opens)}` : 'No opening time set';
}

type Acting = { kind: 'start' } | { kind: 'edit'; event: AdminEvent } | { kind: 'switch'; event: AdminEvent; part: Part };

/** What is open on the website now, the ride's dates, prices and limits, and the other years. */
export default function EventsPage() {
    const { admin, reloadEvents, notify } = useAdminShell();
    const canEdit = hasRole(admin, 'admin');
    const here = useLocation();
    const state = { back: { to: `/admin/events${here.search}`, label: 'events', state: here.state } };
    const list = useLoad(() => adminApi.events.list(), 'events', 'Failed to load events');
    /** Years changed here, as the server sent them back. */
    const [changed, setChanged] = useState<Record<number, AdminEvent>>({});
    /** Counts the saves, so the form starts afresh after each. */
    const [saves, setSaves] = useState(0);
    const [acting, setActing] = useState<Acting | null>(null);

    const events = (list.data?.events ?? []).map(e => changed[e.year] ?? e);
    const now = events.find(e => e.current) ?? events[0];
    const others = events.filter(e => e !== now);
    // Asked again after each save. Once registration is open there is nothing left to get ready.
    const waiting = !!now && !isOpen(now, 'registration');
    const ready = useLoad(() => (waiting ? adminApi.events.readiness(now.year) : Promise.resolve(null)), `${waiting && now.year}|${saves}`, 'Could not check what is still missing');
    // Only for who may see messages: the server refuses the others, and other years.
    const newsYear = can(admin, 'messages') ? events.find(e => e.year === ANNOUNCEMENT_YEAR) : undefined;
    const news = useLoad(() => (newsYear ? adminApi.announcements.list(ANNOUNCEMENT_YEAR) : Promise.resolve(null)), `${!!newsYear}`, 'Could not load the announcements');
    // Old answers do not count: messages go out while this page is open.
    const sent = sentOf(news.loading || news.error ? null : news.data);
    const close = () => setActing(null);
    const keep = (event: AdminEvent) => { setChanged(old => ({ ...old, [event.year]: event })); reloadEvents(); if (event.year === ANNOUNCEMENT_YEAR) news.reload(); };
    const saved = (event: AdminEvent, message: string) => { keep(event); if (event.year === now?.year) setSaves(n => n + 1); notify(message); };
    const started = (year: number) => { close(); setChanged({}); list.reload(); reloadEvents(); notify(`${year} started. Set its dates, then open registration when ready.`); };

    return (
        <>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            <BackLink />
            <PageHeader title="Events" actions={canEdit && now ? <Button onClick={() => setActing({ kind: 'start' })}><LuCalendarPlus aria-hidden /> Start {now.year + 1}</Button> : undefined} />
            {!now && !list.error && <p className="ov-none">{list.data ? 'No events yet.' : 'Loading…'}</p>}

            {now && (
                <section className="ov-panel" aria-labelledby="ev-now">
                    <div className="ov-head"><h2 id="ev-now">{now.year} on the website</h2><span>{now.date ? `Ride day ${formatDay(now.date)}` : 'No ride day yet'}</span></div>
                    <ul className="ev-parts">
                        {PARTS.map(part => {
                            const open = isOpen(now, part.what);
                            const Icon = part.icon;
                            return (
                                <li key={part.what}>
                                    <h3><Icon aria-hidden />{part.label}</h3>
                                    <p><b className={open ? 'is-open' : undefined}>{stateWord(now, part.what)}</b><small>{whenLine(now, part.what)}</small></p>
                                    <Link action className="ad-link" to={inYear(`/admin/${part.page}`, now.year)} state={state}>{part.see}</Link>
                                    {canEdit && <Button kind={open ? 'plain' : 'main'} onClick={() => { if (part.what === 'registration') news.reload(); setActing({ kind: 'switch', event: now, part }); }}>{open ? <LuLock aria-hidden /> : <LuLockOpen aria-hidden />} {open ? 'Close' : 'Open'} {part.name}</Button>}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            )}

            {waiting && (ready.data || ready.error) && (
                <section className="ov-panel" aria-labelledby="ev-ready">
                    <div className="ov-head"><h2 id="ev-ready">Ready to open registration?</h2>{ready.data && <span>{ready.data.ready ? 'Yes, everything is in place' : `${ready.data.checks.filter(c => !c.ok).length} still to do`}</span>}</div>
                    {ready.error ? <ErrorBanner message={ready.error} onAction={ready.reload} /> : <ReadyList checks={ready.data!.checks} />}
                </section>
            )}

            {newsYear && <Announcements event={newsYear} list={news} />}

            {now && (
                <section className="ov-panel" aria-labelledby="ev-set">
                    <div className="ov-head"><h2 id="ev-set">Dates, prices and limits</h2><Link className="ad-link" to={inYear('/admin/pricing', now.year)} state={state}>Entry prices and categories</Link></div>
                    {canEdit ? <EventEditor key={`${now.year}|${saves}`} event={now} sent={sent} onAskSent={news.reload} onSaved={saved} /> : <><Facts facts={eventFacts(now)} /><p className="cm-note">You can only look, so you cannot change events.</p></>}
                </section>
            )}

            {others.length > 0 && (
                <section className="ov-panel" aria-labelledby="ev-others">
                    <div className="ov-head"><h2 id="ev-others">Other years</h2></div>
                    <div className="rg-list">
                        <table className="ad-table mn-table">
                            <thead>
                                <tr>
                                    <th className="ad-th">Year</th>
                                    <th className="ad-th">Ride day</th>
                                    <th className="ad-th">Riders</th>
                                    <th className="ad-th">Feedback</th>
                                    <th className="ad-th" aria-label="Actions" />
                                </tr>
                            </thead>
                            <tbody>
                                {others.map(e => (
                                    <tr key={e.year} className="ad-tr">
                                        <td className="ad-td mn-who"><button type="button" className="mn-name" onClick={() => setActing({ kind: 'edit', event: e })}>{e.year}</button><small className="mn-sub" title={e.name}>{e.name}</small></td>
                                        <td className="ad-td mn-for">{e.date ? formatDay(e.date) : 'Not set'}</td>
                                        <td className="ad-td mn-code"><Link action className="ad-link" to={inYear('/admin/registrations', e.year)} state={state}>See the riders</Link></td>
                                        <td className="ad-td mn-status"><Link className={isOpen(e, 'feedback') ? 'ad-link' : 'mn-link'} to={inYear('/admin/feedback', e.year)} state={state}><span className="ev-phone">Feedback: </span>{isOpen(e, 'feedback') ? 'Open' : 'Closed'}</Link></td>
                                        <td className="ad-td mn-acts">
                                            <span className="ui-icons">
                                                {canEdit && <FeedbackIcon event={e} onClick={() => setActing({ kind: 'switch', event: e, part: PARTS[2] })} />}
                                                <IconButton label={`${canEdit ? 'Edit' : 'View'} ${e.year}`} tip={canEdit ? 'Edit' : 'View'} onClick={() => setActing({ kind: 'edit', event: e })}>{canEdit ? <LuPencil aria-hidden /> : <LuEye aria-hidden />}</IconButton>
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}

            {acting?.kind === 'edit' && (
                <Window title={canEdit ? `Edit ${acting.event.year}` : String(acting.event.year)} sub={acting.event.name} onClose={close}>
                    {canEdit ? <EventEditor event={acting.event} sent={sent} onAskSent={news.reload} onSaved={saved} onClose={close} /> : <Facts facts={eventFacts(acting.event)} />}
                </Window>
            )}
            {acting?.kind === 'switch' && <SwitchWindow event={acting.event} part={acting.part} sent={sent} onSaved={keep} onClose={close} onDone={message => { close(); notify(message); }} />}
            {acting?.kind === 'start' && now && <StartWindow now={now} onClose={close} onDone={started} />}
        </>
    );
}

function FeedbackIcon({ event, onClick }: { event: AdminEvent; onClick: () => void }) {
    const open = isOpen(event, 'feedback');
    return <IconButton label={`${open ? 'Close' : 'Open'} feedback for ${event.year}`} tip={open ? 'Close feedback' : 'Open feedback'} onClick={onClick}>{open ? <LuLock aria-hidden /> : <LuLockOpen aria-hidden />}</IconButton>;
}

/** Registration keeps a closing time that is still ahead; the raffle and feedback lose theirs. */
function closingWords(what: EventWindow, closes: string): string {
    if (what === 'registration' && new Date(closes) > new Date()) return `It closes by itself on ${dayTime(closes)}.`;
    return `The closing time of ${dayTime(closes)} is removed: set a new one afterwards if you need it.`;
}

/** Opens or closes one part now. Shows what visitors will meet, so a missing date or a wrong price is seen first. */
function SwitchWindow({ event: e, part, sent, onSaved, onClose, onDone }: { event: AdminEvent; part: Part; sent: Sent; onSaved: (event: AdminEvent) => void; onClose: () => void; onDone: (message: string) => void }) {
    const open = isOpen(e, part.what);
    const closes = timesOf(e, part.what)[1];
    const asks = !open && part.what === 'registration';
    const ready = useLoad(() => (asks ? adminApi.events.readiness(e.year) : Promise.resolve(null)), `${asks && e.year}`, 'Could not check what is still missing');
    // The announcements have their own sentence here: opening registration changes what the list says about them.
    const missing = ready.data?.checks.filter(c => !c.ok && c.key !== 'announcements') ?? [];
    const news = part.what !== 'registration' ? null : open ? closeWords(e) : openWords(e, sent);
    const facts: Record<EventWindow, Fact[]> = {
        registration: [['Ride day', e.date ? formatDay(e.date) : 'Not set'], ['Rider limit', e.riderCap?.toLocaleString() ?? 'No limit'], ['Hire bike', `${kes(e.bikeHirePrice)}, ${e.bikeStock == null ? 'no limit' : `${e.bikeStock.toLocaleString()} bikes`}`]],
        raffle: [['Ticket price', kes(e.rafflePrice)]],
        feedback: [['Ride', e.name]],
    };
    return (
        <ConfirmWindow
            title={`${open ? 'Close' : 'Open'} ${part.name} for ${e.year}?`}
            body={open ? <>{part.closes}{news && ` ${news}`}</> : <>{part.opens}{closes && ` ${closingWords(part.what, closes)}`}
                {news && <span className="ev-missing">{news}</span>}
                {ready.error && <span className="cm-warn ev-missing">{ready.error}. Look at the list on the Events page first.</span>}
                {missing.length > 0 && <span className="cm-warn ev-missing"><b>Not ready yet.</b> {missing.map(c => c.message).join(' ')}</span>}</>}
            facts={open ? undefined : facts[part.what]}
            confirmLabel={`${open ? 'Close' : 'Open'} ${part.name}`}
            keepLabel="Leave it"
            onConfirm={async () => onSaved((await adminApi.events.setWindow(e.year, part.what, open ? 'close' : 'open')).event)}
            onDone={() => onDone(`${part.label} ${open ? 'closed' : 'opened'}.`)}
            onClose={onClose}
        />
    );
}

/** The next year takes over the whole website, and there is no way back from the admin. */
function StartWindow({ now, onClose, onDone }: { now: AdminEvent; onClose: () => void; onDone: (year: number) => void }) {
    const next = now.year + 1;
    const stops = PARTS.filter(p => p.what !== 'feedback' && isOpen(now, p.what)).map(p => p.name);
    return (
        <ConfirmWindow
            title={`Start ${next}?`}
            body={`The website moves from ${now.year} to ${next} straight away, and this cannot be undone here.${stops.length ? ` It also stops ${stops.join(' and ')} for ${now.year}.` : ''}`}
            facts={[['Circuits and prices', `Copied from ${now.year}`], ['Registration and raffle', 'Closed until you open them'], [`${now.year} riders`, 'Kept, under Other years']]}
            confirmLabel={`Start ${next}`}
            keepLabel="Leave it"
            onConfirm={() => adminApi.events.create(next)}
            onDone={() => onDone(next)}
            onClose={onClose}
        />
    );
}
