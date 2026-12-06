import { describe, expect, it } from 'vitest';
import { CIRCUIT_HIGHLIGHTS, typeHighlight } from './highlights';

describe('typeHighlight', () => {
    it("shows the circuit's own photo for an entry type when there is one", () => {
        expect(typeHighlight('blitz', 'team').src).toContain('blitz-team');
        expect(typeHighlight('corporate', 'individual').src).toContain('corporate-individual');
    });

    it('falls back to a photo per entry type for any other circuit, never throwing', () => {
        expect(typeHighlight('gravel', 'individual').src).toContain('recon-individual');
        expect(typeHighlight('family', 'team').src).toContain('recon-team');
        expect(typeHighlight('family', 'family')).toBe(CIRCUIT_HIGHLIGHTS.family);
    });
});
