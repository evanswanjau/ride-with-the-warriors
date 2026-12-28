import { describe, expect, it } from 'vitest';
import { circuitColour } from './circuitColour';

describe('circuitColour', () => {
    it('gives every circuit its own colour', () => {
        const all = ['blitz', 'recon', 'corporate', 'family'].map(circuitColour);
        expect(new Set(all).size).toBe(4);
        expect(all[0]).toBe('var(--ad-blitz)');
    });
    it('reads an id and a full title the same way', () => {
        expect(circuitColour('Blitz Circuit')).toBe(circuitColour('blitz'));
        expect(circuitColour('RECON')).toBe(circuitColour('recon'));
    });
    it('uses the neutral colour for a circuit it does not know', () => {
        expect(circuitColour('night ride')).toBe('var(--ad-quiet)');
        expect(circuitColour(null)).toBe('var(--ad-quiet)');
        expect(circuitColour('constructor')).toBe('var(--ad-quiet)');
    });
});
