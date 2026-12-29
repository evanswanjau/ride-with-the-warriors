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
/** A queued message without an end of its own is given up after this. */
const KEEP_TRYING = 3 * DAY;

/**
 * When each was queued; false when it was not, null when that is not known. Queued is not delivered:
 * switching off or closing registration holds back what still waits.
 */
export interface Sent { opening: string | false | null; fewPlaces: string | false | null }

export function sentOf(list: AnnouncementList | null): Sent {
    const gone = (kind: AnnouncementItem['kind']) => {
        const item = list?.items.find(i => i.kind === kind);
        return item ? item.sentAt ?? false : null;
    };
    return { opening: gone('opening'), fewPlaces: gone('fewPlaces') };
}

const KENYA = 3 * 60 * MINUTE;

/** When a message that is ready at this time really goes: news goes out from 08:00 up to 19:00 in Kenya (UTC+3, all year). */
function goesAt(ready: number): Date {
    const hour = new Date(ready + KENYA).getUTCHours();
    if (hour >= 8 && hour < 19) return new Date(ready);
    const midnight = Math.floor((ready + KENYA) / DAY) * DAY + (hour >= 19 ? DAY : 0);
    return new Date(midnight + 8 * 60 * MINUTE - KENYA);
}
/** One that has to wait its 15 minutes first. */
const afterWait = (now: Date) => goesAt(now.getTime() + WAIT);
const isNight = (now: Date) => afterWait(now).getTime() !== now.getTime() + WAIT;
const nightNote = (now: Date) => (isNight(now) ? ' Messages only go out between 08:00 and 19:00, so it waits until 08:00.' : '');

/** The server counts the ride day in UTC. */
export const rideOver = (date: string | null | undefined, now: Date) => !!date && now.getTime() >= Date.parse(`${date}T00:00:00Z`) + DAY;

const closedAt = (v: EventFormValues, now: Date) => !!v.registrationClosesAt && Date.parse(v.registrationClosesAt) <= now.getTime();
/** Open by these dates. */
const datesOpen = (v: EventFormValues, now: Date) =>
    !rideOver(v.date, now) && !!v.registrationOpensAt && Date.parse(v.registrationOpensAt) <= now.getTime() && !closedAt(v, now);
/** The server starts nothing for a year that is not the current one. */
const isOpenAt = (e: AdminEvent, v: EventFormValues, now: Date) => !!e.current && datesOpen(v, now);
const openedLongAgo = (v: EventFormValues, at: Date) => at.getTime() - Date.parse(v.registrationOpensAt) > OPENING_WITHIN;

/** The announcement whose turn it is with these values. "Few places left" also needs few places, or a closing day that is near. */
function nextUp(e: AdminEvent, v: EventFormValues, sent: Sent, now: Date): 'opening' | 'fewPlaces' | null {
    const at = afterWait(now);
    if (v.announcements !== 'on' || !isOpenAt(e, v, now) || !isOpenAt(e, v, at)) return null;
    if (!sent.opening && !openedLongAgo(v, at)) return 'opening';
    return sent.fewPlaces ? null : 'fewPlaces';
}

/** A lower limit, or a closing day that is now within a week, can set "few places left" off. */
function placesRunOut(was: EventFormValues, will: EventFormValues, now: Date): boolean {
    const limit = (v: EventFormValues) => Number(v.riderCap) || Infinity;
    const lastWeek = (v: EventFormValues) => !!v.registrationClosesAt && Date.parse(v.registrationClosesAt) - now.getTime() <= 7 * DAY;
    return limit(will) < limit(was) || (lastWeek(will) && !lastWeek(was));
}

/**
 * Whether messages of either can still be waiting at this time. They end 3 days after they were queued;
 * those of "few places left" on the closing day they were queued with, if there was one.
 */
function mayWait({ opening, fewPlaces }: Sent, closingDay: boolean, at: Date): boolean {
    const fresh = (sentAt: Sent['opening']) => sentAt === null || (!!sentAt && at.getTime() < Date.parse(sentAt) + KEEP_TRYING);
    return fresh(opening) || fresh(fewPlaces) || (!!fewPlaces && closingDay);
}

/** The server lets messages that were held back go in its next run, without the 15 minutes. `v`: how things are once they may go. */
function heldWords(v: EventFormValues, sent: Sent, closingDay: boolean, now: Date): string | null {
    const at = goesAt(now.getTime());
    if (!datesOpen(v, at) || !mayWait(sent, closingDay, at)) return null;
    return `If some messages were held back, they ${at > now ? 'wait until 08:00' : 'go out straight away'}.`;
}

const The = (sent: Sent['opening']) => (sent === null ? 'If it has not gone out yet, the' : 'The');
const join = (...parts: (string | null)[]) => parts.filter(Boolean).join(' ') || null;

/** Null without a rider limit and a closing time: then it never goes. `open`: registration is open, so it may be its turn already. */
function fewPlacesWords(v: EventFormValues, sent: Sent, now: Date, open = true): string | null {
    const when = [v.riderCap && 'once 80% of the places are taken', v.registrationClosesAt && 'a week before registration closes'].filter(Boolean).join(', or ');
    return when && `${The(sent.fewPlaces)} “few places left” message goes out to everyone without a place ${when}.${open ? ` If it is that far already, it goes out in about 15 minutes.${nightNote(now)}` : ''}` || null;
}

/** Under the event form: what saving it does to the announcements. Null when nothing changes for them. */
export function switchWords(e: AdminEvent, will: EventFormValues, sent: Sent, now = new Date()): string | null {
    if (e.year !== ANNOUNCEMENT_YEAR) return null;
    const was = formValues(e);
    const [wasOn, on] = [was.announcements === 'on', will.announcements === 'on'];
    // The server never holds "thank you".
    if (wasOn && !on && rideOver(will.date, now)) return 'This does not stop “Thank you”.';
    if (!on) return wasOn ? 'Nobody is told that registration is open, or that few places are left, until you turn this on again. Messages still waiting are held back.' : null;
    if (!wasOn && rideOver(will.date, now)) return 'The ride is over, so nothing goes out by itself.';
    return join(comingWords(e, was, will, sent, now), releaseWords(was, will, sent, now));
}

/** What will be sent that was not going to be. */
function comingWords(e: AdminEvent, was: EventFormValues, will: EventFormValues, sent: Sent, now: Date): string | null {
    const [before, next] = [nextUp(e, was, sent, now), nextUp(e, will, sent, now)];
    if (next === 'opening' && before !== 'opening') return `${The(sent.opening)} opening-day message goes out to everyone in about 15 minutes.${nightNote(now)}`;
    if (next === 'fewPlaces' && (before !== 'fewPlaces' || placesRunOut(was, will, now))) return fewPlacesWords(will, sent, now);
    // Registration opens by itself later, perhaps at night.
    const opens = new Date(will.registrationOpensAt || NaN);
    const later = opens > now;
    if (was.announcements === 'on' && later && was.registrationOpensAt !== will.registrationOpensAt && !sent.opening && isOpenAt(e, will, afterWait(opens))) return `${The(sent.opening)} opening-day message goes out to everyone 15 minutes after registration opens.${nightNote(opens)}`;
    if (was.announcements === 'on' || isOpenAt(e, will, now)) return null;
    if (sent.opening) return sent.fewPlaces ? null : fewPlacesWords(will, sent, now, false);
    return `The site sends the opening-day message to everyone 15 minutes after registration opens, and the “few places left” message to people without a place. Each goes out only once.${later ? nightNote(opens) : ''}`;
}

/** What was held back and may go again: announcements are switched on, or the dates open registration. */
function releaseWords(was: EventFormValues, will: EventFormValues, sent: Sent, now: Date): string | null {
    const closingDay = !!(was.registrationClosesAt || will.registrationClosesAt);
    const free = (v: EventFormValues) => v.announcements === 'on' && datesOpen(v, now);
    if (free(will)) return free(was) ? null : heldWords(will, sent, closingDay, now);
    // Registration opens by itself later.
    const opens = Date.parse(will.registrationOpensAt);
    const changed = was.announcements !== 'on' || was.registrationOpensAt !== will.registrationOpensAt;
    if (!changed || !(opens > now.getTime())) return null;
    const at = goesAt(opens);
    if (!datesOpen(will, at) || !mayWait(sent, closingDay, at)) return null;
    return `If some messages were held back, they ${at.getTime() > opens ? 'wait until 08:00 after registration opens' : 'go out when registration opens'}.`;
}

/** In the window that opens registration: who is told. */
export function openWords(e: AdminEvent, sent: Sent, now = new Date()): string | null {
    if (e.year !== ANNOUNCEMENT_YEAR) return null;
    if (rideOver(e.date, now)) return 'The ride is over, so nobody is told.';
    if (!e.announcementsOn) return 'Announcements are off, so nobody is told.';
    const v = formValues(e);
    // Opening keeps a closing time that is still ahead and removes one that has passed.
    const opened = { ...v, registrationOpensAt: now.toISOString(), registrationClosesAt: closedAt(v, now) ? '' : v.registrationClosesAt };
    const held = heldWords(opened, sent, !!v.registrationClosesAt, now);
    if (sent.opening) return join('The opening-day message has already gone out.', held, sent.fewPlaces ? null : fewPlacesWords(opened, sent, now));
    // Until this message has gone, opening registration starts its 3 days again.
    return join(`The opening-day message goes out after 15 minutes${sent.opening === null ? ', if it has not gone out yet' : ''}.${nightNote(now)}`, held);
}

/** In the window that closes registration. */
export const closeWords = (e: AdminEvent, now = new Date()): string | null =>
    e.year === ANNOUNCEMENT_YEAR && e.announcementsOn && !rideOver(e.date, now) ? 'Announcements that are still waiting are held back too.' : null;

/** When the server may start the opening message, night left aside: 15 minutes after registration opened and after the last change. */
const openingReady = (e: AdminEvent, now: Date) =>
    Math.max(now.getTime(), Date.parse(e.registrationOpensAt!) + WAIT, (Date.parse(e.updatedAt ?? '') || 0) + WAIT);

/** Why an automatic one that has not gone cannot go now; null when it can. */
function stopped(kind: AnnouncementItem['kind'], e: AdminEvent, now: Date): string | null {
    if (kind === 'thanks') return null;
    if (rideOver(e.date, now)) return 'Did not go out: the ride is over';
    const v = formValues(e);
    if (kind === 'fewPlaces') {
        if (closedAt(v, now)) return e.announcementsOn ? 'Cannot go out while registration is closed' : 'Off, and it cannot go out while registration is closed';
        if (v.riderCap || v.registrationClosesAt) return null;
        return e.announcementsOn ? 'Cannot go out: there is no rider limit and no closing time' : 'Off, and it cannot go out without a rider limit or a closing time';
    }
    if (!isOpenAt(e, v, now)) return null;
    // Switching it on starts the 15 minutes again.
    const at = e.announcementsOn ? goesAt(openingReady(e, now)) : afterWait(now);
    return openedLongAgo(v, at) ? 'Did not go out: it can only go within 3 days after registration opens' : null;
}

/** When an automatic one goes, as the end of a sentence. */
function comesAt(kind: AnnouncementItem['kind'], e: AdminEvent, now: Date): string {
    if (kind === 'fewPlaces') return [e.riderCap && 'at 80% of the rider limit', e.registrationClosesAt && '7 days before closing'].filter(Boolean).join(', or ');
    const usual = '15 minutes after registration opens';
    if (isOpenAt(e, formValues(e), now)) {
        const ready = e.announcementsOn ? openingReady(e, now) : now.getTime() + WAIT;
        return goesAt(ready).getTime() > ready ? 'at 08:00' : e.announcementsOn ? usual : 'in about 15 minutes';
    }
    const opens = new Date(e.registrationOpensAt ?? NaN);
    return opens > now && isNight(opens) ? 'at 08:00 after registration opens' : usual;
}

/** A row's line: when it goes out, or when it went. */
export function whenWords(kind: AnnouncementItem['kind'], sentAt: string | null, e: AdminEvent, now = new Date()): string {
    // "Thank you" pressed at night waits for the morning, so its time is when it was queued.
    if (sentAt) return `${kind === 'thanks' ? 'Queued' : 'Started going out'} ${dayTime(sentAt)}`;
    if (kind === 'thanks') return 'When you press Send, after the ride';
    const why = stopped(kind, e, now);
    if (why) return why;
    const when = comesAt(kind, e, now);
    return e.announcementsOn ? when[0].toUpperCase() + when.slice(1) : `Off. If you switch it on: ${when}`;
}

/** "4 emails and 3 SMS" */
export function amounts(emails: number, sms: number): string {
    return [emails && `${emails.toLocaleString()} ${emails === 1 ? 'email' : 'emails'}`, sms && `${sms.toLocaleString()} SMS`].filter(Boolean).join(' and ') || 'nobody';
}

/** The server counts who would get it now. After it went, that is no longer who got it, so nothing is said. */
export function peopleWords({ kind, sentAt, emails, sms }: AnnouncementItem, e: AdminEvent, now = new Date()): string | null {
    if (sentAt || stopped(kind, e, now)) return null;
    return emails + sms ? `${amounts(emails, sms)} if it went out now` : 'Nobody would get it now';
}

/** Why "thank you" cannot be sent now; null when it can. The server refuses it too. */
export function thanksBlocked(e: AdminEvent, { emails, sms }: AnnouncementItem, now = new Date()): string | null {
    if (!e.date) return 'Set the ride day first.';
    if (!rideOver(e.date, now)) return `You can send it after the ride day, ${formatDay(e.date)}.`;
    // Sent to nobody, it would still count as sent.
    return emails + sms === 0 ? 'There is nobody to send it to.' : null;
}
