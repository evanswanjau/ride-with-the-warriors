/** What the check-in desk is told about teams, long lists and things already given. */
import type { CheckInItem, CheckInMarks, CheckInRider, RiderDetail } from '../../../adminTypes';
import { fullName } from './registrationFields';

export interface DeskTeam {
    entryId: string;
    name: string;
    /** How many of them were found. */
    riders: number;
    /** How many of those still wait for theirs. */
    bib: number;
    tshirt: number;
}

/** Riders found who came together, one row for each team or family. */
export function teamsIn(riders: CheckInRider[]): DeskTeam[] {
    const entries = new Map<string, CheckInRider[]>();
    for (const r of riders) if (r.entryId) entries.set(r.entryId, [...(entries.get(r.entryId) ?? []), r]);
    return [...entries].filter(([, all]) => all.length > 1).map(([entryId, all]) => ({
        entryId,
        name: all[0].teamName || `${fullName(all[0])} and family`,
        riders: all.length,
        bib: all.filter(r => !r.checkIn?.bibGivenAt).length,
        tshirt: all.filter(r => !r.checkIn?.tshirtGivenAt).length,
    }));
}

/** The desk gets the first 20 only. */
export function moreFound(shown: number, total: number | undefined): string | null {
    const more = (total ?? 0) - shown;
    return more > 0 ? `${more.toLocaleString()} more ${more === 1 ? 'matches' : 'match'}. Type more of the name, or the bib.` : null;
}

/** The server's "already given" answer as the rider's marks. */
export function givenAlready(item: CheckInItem, details: unknown): Partial<CheckInMarks> | null {
    const { at, by } = (details ?? {}) as { at?: string | null; by?: string | null };
    return at ? { [`${item}GivenAt`]: at, [`${item}GivenBy`]: by ?? null } : null;
}

/** Every rider of a team who gets a bib or T-shirt when it is given to all of them: paid, and without one yet. */
export function stillToGet(riders: RiderDetail[], item: 'bib' | 'tshirt') {
    return riders
        .filter(r => ['PAID', 'CONFIRMED', 'COMPLEMENTARY'].includes(r.registration.status) && !r.checkIn?.[`${item}GivenAt`])
        .map(({ registration: r }) => ({ name: fullName(r), note: (item === 'bib' ? r.bibNumber : r.tshirtSize) ?? undefined }));
}
