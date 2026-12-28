/**
 * What an admin account may open. The server refuses the rest (server/src/middleware/adminAccess.ts);
 * the screens only leave it out. The areas are what is saved: a job is a quick way to tick them.
 */
import { ROLE_LABELS, hasRole, type AdminRole } from './roles';

export type Area = 'checkin' | 'bikes' | 'registrations' | 'money' | 'messages' | 'events';

export const AREAS: { id: Area; label: string; note: string }[] = [
    { id: 'checkin', label: 'Kit check-in', note: 'Give bibs and T-shirts' },
    { id: 'bikes', label: 'Bikes', note: 'Hand over and take back' },
    { id: 'registrations', label: 'Registrations', note: 'Riders, bibs, waiting list' },
    { id: 'money', label: 'Money', note: 'Payments and every amount' },
    { id: 'messages', label: 'Messages', note: 'Write to riders' },
    { id: 'events', label: 'Events and pricing', note: 'Dates, prices, opening' },
];

export const JOBS: { label: string; areas: Area[] }[] = [
    { label: 'Kit desk', areas: ['checkin'] },
    { label: 'Bike desk', areas: ['bikes'] },
    { label: 'Registrations', areas: ['registrations', 'checkin'] },
    { label: 'Money', areas: ['money'] },
    { label: 'Messages', areas: ['messages'] },
    { label: 'Everything', areas: AREAS.map(a => a.id) },
];

type Account = { role?: string; areas?: string[] } | null | undefined;

/** True when they have every one of these areas. */
export const can = (admin: Account, ...needed: Area[]): boolean => !!admin && needed.every(a => admin.role === 'super_admin' || !!admin.areas?.includes(a));

/** The same, for someone who can also change things. */
export const canChange = (admin: Account, ...needed: Area[]): boolean => hasRole(admin, 'admin') && can(admin, ...needed);

/** What is chosen on the invite. `jobs`: the ones picked, so that picking one again takes its ticks away. */
export interface Pick {
    role: AdminRole;
    areas: Area[];
    jobs: string[];
}

const inOrder = (areas: Area[]) => AREAS.map(a => a.id).filter(a => areas.includes(a));
const areasOf = (job: string) => JOBS.find(j => j.label === job)?.areas ?? [];
const sameAreas = (a: string[], b: string[]) => a.length === b.length && a.every(x => b.includes(x));

export function toggleJob(pick: Pick, job: string): Pick {
    // From super admin a job is always picked, never dropped.
    const role = pick.role === 'super_admin' ? 'admin' : pick.role;
    const picked = pick.jobs.includes(job);
    if (picked && role === pick.role) {
        const jobs = pick.jobs.filter(j => j !== job);
        const kept = jobs.flatMap(areasOf);
        return { role, jobs, areas: pick.areas.filter(a => !areasOf(job).includes(a) || kept.includes(a)) };
    }
    return { role, jobs: picked ? pick.jobs : [...pick.jobs, job], areas: inOrder([...pick.areas, ...areasOf(job)]) };
}

export function toggleArea(pick: Pick, area: Area): Pick {
    const areas = pick.areas.includes(area) ? pick.areas.filter(a => a !== area) : inOrder([...pick.areas, area]);
    return { ...pick, areas, jobs: pick.jobs.filter(j => areasOf(j).every(a => areas.includes(a))) };
}

/** The ticks are kept, for when it is a slip. */
export const toggleSuper = (pick: Pick): Pick => ({ ...pick, role: pick.role === 'super_admin' ? 'admin' : 'super_admin' });

/** An account as it is now: the job its ticks are, or the ones they are made of. */
export function pickOf(account: { role: string; areas: string[] }): Pick {
    const role = account.role as AdminRole;
    if (role === 'super_admin') return { role, areas: [], jobs: [] };
    const areas = inOrder(account.areas as Area[]);
    const exact = JOBS.find(j => sameAreas(j.areas, areas));
    if (exact) return { role, areas, jobs: [exact.label] };
    const fits = JOBS.filter(j => j.areas.every(a => areas.includes(a)));
    // Kit desk is already part of Registrations.
    return { role, areas, jobs: fits.filter(j => !fits.some(o => o !== j && o.areas.length > j.areas.length && j.areas.every(a => o.areas.includes(a)))).map(j => j.label) };
}

const namesOf = (areas: string[]) => AREAS.filter(a => areas.includes(a.id)).map(a => a.label);

/** For the list of admins: the job, or the areas when they are no job. */
export function accessWords(role: string, areas: string[]): string {
    if (role === 'super_admin') return ROLE_LABELS.super_admin;
    const what = JOBS.find(j => sameAreas(j.areas, areas))?.label ?? (namesOf(areas).join(', ') || 'Nothing yet');
    return role === 'viewer' ? `${what}, can only look` : what;
}

/** For the one invited, who does not know our jobs. */
export function areaWords(role: string, areas: string[]): string {
    if (role === 'super_admin') return 'everything, as a super admin';
    const names = namesOf(areas);
    return `${[names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' and ')}${role === 'viewer' ? ', to look at' : ''}`;
}
