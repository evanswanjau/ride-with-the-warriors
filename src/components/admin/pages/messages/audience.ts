/** Who a message goes to, read from the page's address and what was typed. */
import type { BulkAudience, CsvRecipient } from '../../../../adminTypes';
import { inYear, searchLink } from '../../links';
import { kenyaToday, rangeLabel } from '../../ui/dates';
import { chosenLabel, listQuery, STATUS_TABS, TICK_FILTERS } from '../registrationFilters';
import type { Draft } from './useDraft';

export type Group = 'riders' | 'raffle' | 'donors' | 'notify' | 'opening' | 'typed' | 'file';
export const GROUPS: readonly (readonly [Group, string])[] = [['riders', 'Riders'], ['raffle', 'Raffle buyers'], ['donors', 'Donors'], ['notify', 'Asked to be told'], ['opening', 'Everyone'], ['typed', 'Type them in'], ['file', 'From a file']];
const AT_SERVER = { riders: 'cyclist', raffle: 'raffle', donors: 'donor', notify: 'notify', opening: 'opening', typed: 'custom', file: 'csv' } as const;

/** News: people who unsubscribed are left out, and the server adds a stop link. Riders still hear about their ride. */
export const hasStopLink = (group: Group): boolean => ['raffle', 'donors', 'notify', 'opening'].includes(group);

/** An uploaded list. */
export interface PeopleFile { name: string; people: CsvRecipient[]; errors: string[] }

type Address = { get: (key: string) => string; list: (key: string) => string[] };

/** ?group=raffle; riders when nothing, or something unknown, is asked for. */
export const groupOf = ({ get }: Address): Group => GROUPS.find(([g]) => g === get('group'))?.[0] ?? 'riders';

export function audienceOf(url: Address, draft: Draft, file: PeopleFile | null, year: number | undefined): BulkAudience {
    const group = groupOf(url);
    return {
        mode: draft.mode,
        targetEntity: AT_SERVER[group],
        year,
        ...(group === 'riders' ? { filters: listQuery(url, year) } : {}),
        ...(group === 'raffle' || group === 'donors' ? { targetStatus: url.get('status').toLowerCase() } : {}),
        ...(group === 'typed' ? { customPhones: draft.phones, customEmails: draft.emails } : {}),
        ...(group === 'file' ? { csvRecipients: file?.people ?? [] } : {}),
    };
}

/** "Riders: not paid for over 7 days, Blitz", for the last look before sending. */
export function audienceWords(url: Address): string {
    const group = groupOf(url);
    const name = GROUPS.find(([g]) => g === group)![1];
    if (group === 'notify') return 'People who asked to be told';
    if (group === 'opening') return 'Everyone: every email and phone number we have, without admins and people who unsubscribed';
    if (group === 'typed') return 'The people you typed in';
    if (group === 'file') return 'The people in your file';
    const status = url.get('late') ? 'not paid for over 7 days' : STATUS_TABS.find(t => t.value && t.value === url.get('status'))?.label.toLowerCase();
    const search = url.get('search').trim();
    const filters = group !== 'riders' ? [] : [
        ...TICK_FILTERS.map(f => chosenLabel(f, url.list(f.key))),
        rangeLabel({ from: url.get('from'), to: url.get('to') }, kenyaToday()),
        search && `“${search}”`,
    ];
    const words = [status, ...filters].filter(Boolean);
    return `${name}: ${words.length ? words.join(', ') : 'all of them'}`;
}

/** The same people on their own page, with the same filters. None for typed or uploaded lists. */
export function listLink(group: Group, pageSearch: string): { to: string; label: string } | null {
    const params = new URLSearchParams(pageSearch);
    params.delete('group');
    if (group === 'riders') return { to: `/admin/registrations?${params}`, label: 'See these riders' };
    if (group === 'raffle') return { to: `/admin/raffle?${params}`, label: 'See their tickets' };
    if (group === 'donors') {
        if (params.get('status') === 'UNPAID') params.set('status', 'PENDING,FAILED');
        return { to: `/admin/donations?${params}`, label: 'See their donations' };
    }
    return null;
}

/** Where one of them can be looked at or put right. */
export function personLink(group: Group, id: string, year: number | undefined): string | null {
    if (group === 'riders') return inYear(`/admin/registrations/${encodeURIComponent(id)}`, year);
    if (group === 'raffle') return searchLink('raffle', id, year);
    return group === 'donors' ? searchLink('donations', id, year) : null;
}
