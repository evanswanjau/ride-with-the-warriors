import { describe, expect, it } from 'vitest';
import { priceLine } from './circuitPrices';

const row = (circuitId: string, type: string, categoryName: string, price: number) => ({ circuitId, type, categoryName, price });

describe('priceLine', () => {
    const list = [
        row('recon', 'individual', 'Individual', 2500), row('recon', 'individual', 'Vanguard', 2500), row('recon', 'team', 'Recon Team', 11000),
        row('blitz', 'individual', 'Airborne', 3000), row('blitz', 'individual', 'Veterans', 2500),
        row('family', 'family', 'Cubs', 1200), row('family', 'family', 'Champs', 1200), row('family', 'family', 'Parent', 2500),
    ];

    it("reads the event's prices, not last year's", () => {
        expect(priceLine(list, 'recon')).toBe('KES 2,500 (Individual) / KES 11,000 (Team)');
        expect(priceLine(list, 'blitz')).toBe('KES 2,500–3,000 (Individual)');
        expect(priceLine(list, 'family')).toBe('KES 1,200 (Cubs/Champs) / KES 2,500 (Parent)');
    });

    it('has no line for a circuit without prices', () => {
        expect(priceLine(list, 'corporate')).toBeNull();
        expect(priceLine([], 'recon')).toBeNull();
    });
});
