/**
 * What the Events page says about the announcements. The rules are the server's
 * (server/src/services/announcements.ts); the screens only say what it will do.
 */
import type { AdminEvent, AnnouncementItem, AnnouncementList } from '../../../adminTypes';
import { dayTime, formatDay } from '../ui/format';
import { ANNOUNCEMENT_YEAR, formValues, type EventFormValues } from './eventForm';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** The server waits this long after any change to the event. */
const WAIT = 15 * MINUTE;
/** Later than this after registration opened, the opening message no longer goes out. */
const OPENING_WITHIN = 3 * DAY;

/** Whether each has gone out; null when that is not known. */
export interface Sent { opening: boolean | null; fewPlaces: boolean | null }

export function sentOf(list: AnnouncementList | null): Sent {
    const gone = (kind: AnnouncementItem['kind']) => {
        const item = list?.items.find(i => i.kind === kind);
        return item ? !!item.sentAt : null;
    };
    return { opening: gone('opening'), fewPlaces: gone('fewPlaces') };
}

/** News goes out from 08:00 up to 19:00 in Kenya (UTC+3, all year). */
function nightNote(now: Date): string {
    const hour = (new Date(now.getTime() + WAIT).getUTCHours() + 3) % 24;
    return hour >= 8 && hour < 19 ? '' : ' Messages only go out between 08:00 and 19:00, so it waits until 08:00.';
}

/** The server counts the ride day in UTC. */
const rideOver = (date: string | null | undefined, now: Date) => !!date && now.getTime() >= Date.parse(`${date}T00:00:00Z`) + DAY;

/** Open by these dates. The server never looks at a year that is not the current one. */
function isOpenAt(e: AdminEvent, v: EventFormValues, now: Date): boolean {
    return !!e.current && !rideOver(v.date, now) && !!v.registrationOpensAt && Date.parse(v.registrationOpensAt) <= now.getTime()
        && (!v.registrationClosesAt || Date.parse(v.registrationClosesAt) > now.getTime());
}
const openedLongAgo = (v: EventFormValues, now: Date) => now.getTime() - Date.parse(v.registrationOpensAt) > OPENING_WITHIN;

/** The announcement whose turn it is with these values. "Few places left" also needs few places, or a closing day that is near. */
function nextUp(e: AdminEvent, v: EventFormValues, sent: Sent, now: Date): 'opening' | 'fewPlaces' | null {
    if (v.announcements !== 'on' || !isOpenAt(e, v, now)) return null;
    if (!sent.opening && !openedLongAgo(v, now)) return 'opening';
    return sent.fewPlaces ? null : 'fewPlaces';
}

/** A lower limit, or a closing day that is now within a week, can set "few places left" off. */
function placesRunOut(was: EventFormValues, will: EventFormValues, now: Date): boolean {
    const limit = (v: EventFormValues) => Number(v.riderCap) || Infinity;
    const lastWeek = (v: EventFormValues) => !!v.registrationClosesAt && Date.parse(v.registrationClosesAt) - now.getTime() <= 7 * DAY;
    return limit(will) < limit(was) || (lastWeek(will) && !lastWeek(was));
}

const The = (sent: boolean | null) => (sent === null ? 'If it has not gone out yet, the' : 'The');

const fewPlacesWords = (sent: Sent, now: Date) =>
    `${The(sent.fewPlaces)} “few places left” message goes out to everyone without a place once 80% of the places are taken, or a week before registration closes. If it is that far already, it goes out in about 15 minutes.${nightNote(now)}`;

/** Under the event form: what saving it does to the announcements. Null when nothing changes for them. */
export function switchWords(e: AdminEvent, will: EventFormValues, sent: Sent, now = new Date()): string | null {
    if (e.year !== ANNOUNCEMENT_YEAR) return null;
    const was = formValues(e);
    const [wasOn, on] = [was.announcements === 'on', will.announcements === 'on'];
    if (!on) return wasOn ? 'Nobody is told that registration is open, or that few places are left, until you turn this on again. Messages still waiting are held back.' : null;
    if (!wasOn && rideOver(will.date, now)) return 'The ride is over, so nothing goes out by itself.';

    const [before, next] = [nextUp(e, was, sent, now), nextUp(e, will, sent, now)];
    if (next === 'opening' && before !== 'opening') return `${The(sent.opening)} opening-day message goes out to everyone in about 15 minutes.${nightNote(now)}`;
    if (next === 'fewPlaces' && (before !== 'fewPlaces' || placesRunOut(was, will, now))) return fewPlacesWords(sent, now);
    if (wasOn || isOpenAt(e, will, now)) return null;
    return 'The site sends the opening-day message to everyone 15 minutes after registration opens, and the “few places left” message to people without a place. Each goes out only once.';
}

/** In the window that opens registration: who is told. */
export function openWords(e: AdminEvent, sent: Sent, now = new Date()): string | null {
    if (e.year !== ANNOUNCEMENT_YEAR) return null;
    if (!e.announcementsOn) return 'Announcements are off, so nobody is told.';
    if (sent.opening) return `The opening-day message has already gone out.${sent.fewPlaces ? '' : ` ${fewPlacesWords(sent, now)}`}`;
    // Until this message has gone, opening registration starts its 3 days again.
    return `The opening-day message goes out after 15 minutes${sent.opening === null ? ', if it has not gone out yet' : ''}.${nightNote(now)}`;
}

/** Why an automatic one that has not gone will not go any more; null while it still can. */
export function tooLate(kind: AnnouncementItem['kind'], e: AdminEvent, now = new Date()): string | null {
    if (kind === 'thanks') return null;
    if (rideOver(e.date, now)) return 'the ride is over';
    const v = formValues(e);
    return kind === 'opening' && isOpenAt(e, v, now) && openedLongAgo(v, now) ? 'registration opened more than 3 days ago' : null;
}

/** A row's line: when it goes out, or when it went. */
export function whenWords(kind: AnnouncementItem['kind'], sentAt: string | null, e: AdminEvent, now = new Date()): string {
    // "Thank you" pressed at night waits for the morning, so its time is when it was queued.
    if (sentAt) return `${kind === 'thanks' ? 'Queued' : 'Started going out'} ${dayTime(sentAt)}`;
    if (kind === 'thanks') return 'When you press Send, after the ride';
    const late = tooLate(kind, e, now);
    if (late) return `Did not go out: ${late}`;
    if (kind === 'opening') return e.announcementsOn ? '15 minutes after registration opens' : `Off. If you switch it on: ${isOpenAt(e, formValues(e), now) ? 'in about 15 minutes' : '15 minutes after registration opens'}`;
    return e.announcementsOn ? 'At 80% of the rider limit, or 7 days before closing' : 'Off. If you switch it on: at 80% of the rider limit, or 7 days before closing';
}

/** "4 emails and 3 SMS" */
export function amounts(emails: number, sms: number): string {
    return [emails && `${emails.toLocaleString()} ${emails === 1 ? 'email' : 'emails'}`, sms && `${sms.toLocaleString()} SMS`].filter(Boolean).join(' and ') || 'nobody';
}

/** The server counts who would get it now. After it went, that is no longer who got it, so nothing is said. */
export function peopleWords({ sentAt, emails, sms }: Pick<AnnouncementItem, 'sentAt' | 'emails' | 'sms'>): string | null {
    if (sentAt) return null;
    return emails + sms ? `${amounts(emails, sms)} if it went out now` : 'Nobody would get it now';
}

/** Why "thank you" cannot be sent now; null when it can. The server refuses it too. */
export function thanksBlocked(e: AdminEvent, { emails, sms }: AnnouncementItem, now = new Date()): string | null {
    if (!e.date) return 'Set the ride day first.';
    if (!rideOver(e.date, now)) return `You can send it after the ride day, ${formatDay(e.date)}.`;
    // Sent to nobody, it would still count as sent.
    return emails + sms === 0 ? 'There is nobody to send it to.' : null;
}
