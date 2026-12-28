import { LuBike, LuCake, LuFlag, LuShapes, LuShield, LuShirt, LuUser, LuUsers, LuWallet } from 'react-icons/lu';
import type { IconType } from 'react-icons';
import type { OptionCounts } from '../../../adminTypes';
import type { Query } from '../api/http';
import type { TickOption } from '../ui/FilterButton';
import { cap } from '../ui/format';

/** Riders who have a place count as paid: confirmed by hand and free entries too, as on the Overview. */
export const HAS_PLACE = ['PAID', 'CONFIRMED', 'COMPLEMENTARY'];
export const STATUS_TABS = [
    { value: '', label: 'All', statuses: [] },
    { value: 'PAID', label: 'Paid', statuses: HAS_PLACE },
    { value: 'UNPAID', label: 'Not paid', statuses: ['UNPAID'] },
    { value: 'CANCELLED', label: 'Cancelled', statuses: ['CANCELLED'] },
];

export const KIT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export interface FilterDef {
    /** Its name in the page's address. */
    key: string;
    /** Its name at the server. */
    param: keyof OptionCounts;
    label: string;
    icon: IconType;
    /** Fixed choices in order; without them the list is what the riders have. */
    choices?: readonly (readonly [value: string, label: string])[];
}

/** Always in the row; the others are under "More filters" until chosen. */
export const MAIN_FILTERS: FilterDef[] = [
    { key: 'circuit', param: 'circuitId', label: 'Circuit', icon: LuFlag },
    { key: 'category', param: 'category', label: 'Category', icon: LuShapes },
];
export const EXTRA_FILTERS: FilterDef[] = [
    { key: 'entry', param: 'type', label: 'Entry', icon: LuUsers, choices: [['individual', 'Individual'], ['team', 'Team'], ['family', 'Family']] },
    { key: 'gender', param: 'gender', label: 'Gender', icon: LuUser, choices: [['female', 'Women'], ['male', 'Men']] },
    { key: 'military', param: 'isMilitary', label: 'Military', icon: LuShield, choices: [['true', 'Military'], ['false', 'Civilian']] },
    { key: 'place', param: 'place', label: 'How they paid', icon: LuWallet, choices: [['PAID', 'Paid'], ['COMPLEMENTARY', 'Free entry'], ['CONFIRMED', 'Confirmed by hand']] },
    { key: 'age', param: 'age', label: 'Age', icon: LuCake, choices: [['<18', 'Under 18'], ['18-25', '18 to 25'], ['26-35', '26 to 35'], ['36-45', '36 to 45'], ['46-55', '46 to 55'], ['55+', '56 and over']] },
    { key: 'kit', param: 'kit', label: 'Kit size', icon: LuShirt, choices: KIT_SIZES.map(s => [s, s] as const) },
    { key: 'bike', param: 'bike', label: 'Hire bike', icon: LuBike, choices: [['true', 'Hiring a bike'], ['false', 'Own bike']] },
];
export const TICK_FILTERS = [...MAIN_FILTERS, ...EXTRA_FILTERS];

/** The list's options: the fixed choices, anything else riders have, and what is ticked even when nobody is left. */
export function tickOptions(def: FilterDef, counts: OptionCounts | null | undefined, chosen: string[]): TickOption[] {
    const rows = counts?.[def.param];
    const names = new Map(def.choices);
    const found = (rows ?? []).filter(r => r.count > 0).map(r => r.value);
    // Without fixed choices the biggest group comes first.
    const extra = [...found].sort((a, b) => (rows!.find(r => r.value === b)!.count - rows!.find(r => r.value === a)!.count));
    return [...new Set([...names.keys(), ...extra, ...chosen])].map(value => ({
        value,
        label: names.get(value) ?? cap(value.replaceAll('_', ' ')),
        count: rows ? (rows.find(r => r.value === value)?.count ?? 0) : undefined,
    }));
}

/** "Blitz", "Blitz, Recon", then "3 chosen". */
export function chosenLabel(def: FilterDef, chosen: string[]): string {
    if (chosen.length > 2) return `${chosen.length} chosen`;
    const names = new Map(def.choices);
    return chosen.map(v => names.get(v) ?? cap(v.replaceAll('_', ' '))).join(', ');
}

type Address = { get: (key: string) => string };

/** What the server is asked for, from the page's address. */
export function listQuery({ get }: Address, year: number | undefined): Query {
    const tab = STATUS_TABS.find(t => t.value === get('status')) ?? STATUS_TABS[0];
    return {
        year,
        search: get('search').trim(),
        status: tab.statuses.join(','),
        late: get('late') ? 'true' : '',
        // Riders with a place whose bib is still missing; opened from Bibs.
        bib: get('bib') === 'missing' ? 'missing' : '',
        dateFrom: get('from'),
        dateTo: get('to'),
        ...Object.fromEntries(TICK_FILTERS.map(f => [f.param, get(f.key)])),
    };
}

/** Everything "Clear all" removes. The status tab stays. */
export const CLEARED = Object.fromEntries(['search', 'from', 'to', 'bib', ...TICK_FILTERS.map(f => f.key)].map(k => [k, '']));

/** Communications with the list's own filters (and `change` to them), to write to those riders. Nothing is sent by opening it. */
export function messageLink(listSearch: string, change: Record<string, string> = {}): string {
    const params = new URLSearchParams(listSearch);
    for (const [key, value] of Object.entries(change)) if (value) params.set(key, value); else params.delete(key);
    ['page', 'sort', 'dir'].forEach(key => params.delete(key));
    params.set('group', 'riders');
    return `/admin/communications?${params}`;
}
