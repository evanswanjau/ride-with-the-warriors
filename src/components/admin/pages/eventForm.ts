/** Converting between an event and the Events page edit form. */
import type { AdminEvent, EventChanges, EventWindow } from '../../../adminTypes';
import type { Fact } from '../ui/Facts';
import { dayTime, formatDay, kes } from '../ui/format';

/** The approved texts are about this year, so no other year has announcements. */
export const ANNOUNCEMENT_YEAR = 2027;

export interface EventFormValues {
    name: string;
    date: string;
    location: string;
    registrationOpensAt: string;
    registrationClosesAt: string;
    raffleOpensAt: string;
    raffleClosesAt: string;
    feedbackOpensAt: string;
    feedbackClosesAt: string;
    rafflePrice: string;
    bikeHirePrice: string;
    bikeStock: string;
    riderCap: string;
    /** 'on' or 'off': the site reminds people to pay, and riders of the ride, by itself. */
    reminders: string;
    /** 'on' or 'off': the site tells people by itself that registration is open, and that few places are left. */
    announcements: string;
}

const DATE_TIMES = ['registrationOpensAt', 'registrationClosesAt', 'raffleOpensAt', 'raffleClosesAt', 'feedbackOpensAt', 'feedbackClosesAt'] as const;

/** ISO time -> value for <input type="datetime-local"> in the admin's own time zone. */
export function toLocalInput(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
    return local.toISOString().slice(0, 16);
}

/** <input type="datetime-local"> value -> ISO time; empty means "no date". */
export function fromLocalInput(value: string): string | null {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function formValues(e: AdminEvent): EventFormValues {
    return {
        name: e.name ?? '',
        date: e.date ?? '',
        location: e.location ?? '',
        registrationOpensAt: toLocalInput(e.registrationOpensAt),
        registrationClosesAt: toLocalInput(e.registrationClosesAt),
        raffleOpensAt: toLocalInput(e.raffleOpensAt),
        raffleClosesAt: toLocalInput(e.raffleClosesAt),
        feedbackOpensAt: toLocalInput(e.feedbackOpensAt),
        feedbackClosesAt: toLocalInput(e.feedbackClosesAt),
        rafflePrice: String(e.rafflePrice ?? ''),
        bikeHirePrice: String(e.bikeHirePrice ?? ''),
        bikeStock: e.bikeStock == null ? '' : String(e.bikeStock),
        riderCap: e.riderCap == null ? '' : String(e.riderCap),
        reminders: e.remindersOn === false ? 'off' : 'on',
        announcements: e.announcementsOn ? 'on' : 'off',
    };
}

const optionalNumber = (v: string) => (v.trim() === '' ? null : Number(v));

/** Form -> PATCH body. Empty optional numbers mean "no limit". */
export function changesFrom(v: EventFormValues): EventChanges {
    const changes: EventChanges = {
        name: v.name.trim(),
        date: v.date || null,
        location: v.location.trim() || null,
        rafflePrice: Number(v.rafflePrice || 0),
        bikeHirePrice: Number(v.bikeHirePrice || 0),
        bikeStock: optionalNumber(v.bikeStock),
        riderCap: optionalNumber(v.riderCap),
        remindersOn: v.reminders === 'on',
        announcementsOn: v.announcements === 'on',
    };
    for (const key of DATE_TIMES) changes[key] = fromLocalInput(v[key]);
    return changes;
}

/** Only what was typed, so saving never undoes what someone else changed meanwhile. */
export function editsFrom(before: EventFormValues, after: EventFormValues): EventChanges {
    const changes = changesFrom(after);
    const box = (key: string) => (key === 'remindersOn' ? 'reminders' : key === 'announcementsOn' ? 'announcements' : key) as keyof EventFormValues;
    return Object.fromEntries(Object.entries(changes).filter(([key]) => before[box(key)] !== after[box(key)]));
}

const NUMBERS = [['rafflePrice', 'Raffle price', 0], ['bikeHirePrice', 'Bike hire price', 0], ['bikeStock', 'Bike stock', 0], ['riderCap', 'Rider limit', 1]] as const;
const PAIRS = [['Registration', 'registrationOpensAt', 'registrationClosesAt'], ['Raffle', 'raffleOpensAt', 'raffleClosesAt'], ['Feedback', 'feedbackOpensAt', 'feedbackClosesAt']] as const;

/** What is wrong, by field; empty when the form can be saved. */
export function formMistakes(v: EventFormValues): Partial<Record<keyof EventFormValues, string>> {
    const found: Partial<Record<keyof EventFormValues, string>> = {};
    if (!v.name.trim()) found.name = 'Enter the event name.';
    for (const [key, label, min] of NUMBERS) {
        const text = v[key].trim();
        // Without a limit a box may be empty; an empty price would quietly become free.
        if (text === '') { if (key === 'rafflePrice' || key === 'bikeHirePrice') found[key] = 'Write a price. 0 is free.'; continue; }
        const n = Number(text);
        if (!Number.isInteger(n) || n < min) found[key] = `${label} must be a whole number${min ? ` of at least ${min}` : ''}.`;
    }
    for (const [label, opens, closes] of PAIRS) {
        // Equal is fine: Open and then Close in the same minute shows the same time (inputs drop seconds).
        if (v[opens] && v[closes] && new Date(v[closes]) < new Date(v[opens])) found[closes] = `${label} cannot close before it opens.`;
    }
    return found;
}

/** Whether registration, the raffle or feedback takes people now. Only the current year can take entries and tickets. */
export function isOpen(e: AdminEvent, what: EventWindow): boolean {
    if (what === 'feedback') return !!e.feedbackOpen;
    if (!e.current) return false;
    // The server's own answer: after the ride the state says "finished" even while entries are still taken.
    return what === 'registration' ? e.registrationOpen ?? e.registrationState === 'open' : e.raffleOpen ?? e.raffleState === 'open';
}

/** What new dates would open or close the moment they are saved: "open registration". */
export function changesAtOnce(e: AdminEvent, v: EventFormValues): string[] {
    const before = formValues(e);
    const now = Date.now();
    return PAIRS.flatMap(([label, opens, closes]) => {
        const what = label.toLowerCase() as EventWindow;
        if ((what !== 'feedback' && !e.current) || (v[opens] === before[opens] && v[closes] === before[closes])) return [];
        const will = !!v[opens] && Date.parse(v[opens]) <= now && (!v[closes] || Date.parse(v[closes]) > now);
        return will === isOpen(e, what) ? [] : [`${will ? 'open' : 'close'} ${what === 'raffle' ? 'the raffle' : what}`];
    });
}

/** The form's values to read, for admins who cannot change events. */
export function eventFacts(e: AdminEvent): Fact[] {
    const from = (opens?: string | null, closes?: string | null) => [opens && `from ${dayTime(opens)}`, closes && `until ${dayTime(closes)}`].filter(Boolean).join(' ') || 'Not set';
    const limit = (n?: number | null) => n?.toLocaleString() ?? 'No limit';
    return [
        ['Ride day', e.date ? formatDay(e.date) : 'Not set'],
        ['Place', e.location || 'Not set'],
        ['Rider limit', limit(e.riderCap)],
        ['Registration', from(e.registrationOpensAt, e.registrationClosesAt)],
        ['Raffle', from(e.raffleOpensAt, e.raffleClosesAt)],
        ['Feedback', from(e.feedbackOpensAt, e.feedbackClosesAt)],
        ['Raffle ticket', kes(e.rafflePrice)],
        ['Hire bike', kes(e.bikeHirePrice)],
        ['Hire bikes', limit(e.bikeStock)],
        ['Automatic reminders', e.remindersOn === false ? 'Off' : 'On'],
        ...(e.year === ANNOUNCEMENT_YEAR ? [['Automatic announcements', e.announcementsOn ? 'On' : 'Off'] as const] : []),
    ];
}
