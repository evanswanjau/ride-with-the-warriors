import type { Query } from '../api/http';
import type { TickOption } from '../ui/FilterButton';

/** Tickets the raffle hopes to sell in a year. */
export const RAFFLE_TARGET = 300;

/** A filter with a tick list, on Payments, Raffle and Donations. */
export interface Tick {
    /** Its name in the page's address. */
    key: string;
    label: string;
    /** Words for the values, in the list's order; a value without words shows as it is. */
    names: Record<string, string>;
    /** How many of each; undefined while they load. */
    counts?: { value: string; count: number }[];
}

/** The named choices, anything else the list has, and what is ticked even when nothing is left. */
export function tickOptions({ names, counts }: Tick, chosen: string[]): TickOption[] {
    return [...new Set([...Object.keys(names), ...(counts ?? []).map(c => c.value), ...chosen])].map(value => ({
        value,
        label: names[value] ?? value,
        count: counts && (counts.find(c => c.value === value)?.count ?? 0),
    }));
}

/** "Raffle", "Raffle, Donation", then "3 chosen". */
export const chosenWords = ({ names }: Tick, chosen: string[]): string => (chosen.length > 2 ? `${chosen.length} chosen` : chosen.map(v => names[v] ?? v).join(', '));

type Address = { get: (key: string) => string };

/** The part of the server's question every money list shares, from the page's address. */
export const moneyQuery = ({ get }: Address, year: number | undefined): Query => ({ year, search: get('search').trim(), dateFrom: get('from'), dateTo: get('to') });

export const pageNumber = ({ get }: Address): number => Math.max(1, Math.floor(Number(get('page'))) || 1);
