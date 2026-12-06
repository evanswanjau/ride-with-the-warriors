/**
 * The fee line on the Circuits page, from the current event's price list
 * (GET /registrations/config/categories), e.g. "KES 2,000 (Individual) / KES 9,000 (Team)".
 */
import type { PricingCategory } from '../types';

const kes = (n: number) => `KES ${n.toLocaleString('en-KE')}`;

function range(prices: number[]): string {
    const lo = Math.min(...prices);
    const hi = Math.max(...prices);
    return lo === hi ? kes(lo) : `${kes(lo)}–${hi.toLocaleString('en-KE')}`;
}

/** The fee line for a circuit; null when the event has no prices for it yet. */
export function priceLine(categories: Pick<PricingCategory, 'circuitId' | 'type' | 'categoryName' | 'price'>[], circuitId: string): string | null {
    const mine = categories.filter(c => c.circuitId === circuitId && c.price > 0);
    if (mine.length === 0) return null;
    const family = mine.filter(c => c.type === 'family');
    if (family.length > 0) {
        // Family prices by amount: "KES 1,000 (Cubs/Champs) / KES 2,000 (Parent)".
        const byPrice = new Map<number, string[]>();
        for (const c of family) byPrice.set(c.price, [...(byPrice.get(c.price) ?? []), c.categoryName]);
        return [...byPrice].sort(([a], [b]) => a - b).map(([p, names]) => `${kes(p)} (${names.join('/')})`).join(' / ');
    }
    const parts: string[] = [];
    const solo = mine.filter(c => c.type === 'individual').map(c => c.price);
    const team = mine.filter(c => c.type === 'team').map(c => c.price);
    if (solo.length) parts.push(`${range(solo)} (Individual)`);
    if (team.length) parts.push(`${range(team)} (Team)`);
    return parts.join(' / ') || null;
}
