import { RIDE_START_TIME } from '../config/edition';

/**
 * The next event. `date` is the first start on ride day, in Nairobi time; with null the
 * portal says "Date to be announced" instead of a countdown.
 */
export const NEXT_EVENT: { year: number; name: string; date: string | null; venue: string | null } = {
    year: 2027,
    name: 'Ride With The Warriors 2027',
    date: `2027-05-09T${RIDE_START_TIME}:00+03:00`,
    venue: 'Ulinzi Sports Complex',
};

/** Entries for any year before the next event are history: shown as they were, never changed. */
export const isPastYear = (year: number) => year < NEXT_EVENT.year;

export function countdown(targetIso: string, now = Date.now()) {
    const ms = Math.max(0, new Date(targetIso).getTime() - now);
    const days = Math.floor(ms / 86_400_000);
    const hours = Math.floor((ms % 86_400_000) / 3_600_000);
    const minutes = Math.floor((ms % 3_600_000) / 60_000);
    return { days, hours, minutes, done: ms === 0 };
}
