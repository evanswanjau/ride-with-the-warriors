import { describe, expect, it } from 'vitest';
import { bibEms, bibNumberSize } from './bibFit';

describe('bib number size', () => {
    // "10000-12": a team past a full range with a two-digit rider, the longest the numbering gives.
    it.each(['1', '7001', '8888', '7001-3', 'C1000', '10000-12'])('%s stays inside the bib', bib => {
        const size = bibNumberSize(bib);
        expect(size * bibEms(bib)).toBeLessThanOrEqual(90.5); // 10 of 210 mm clear on each side
        expect(size * 0.75).toBeLessThanOrEqual(34.5); // capital height, 80% of the middle
    });

    it('gives a shorter number more size', () => {
        expect(bibNumberSize('7001')).toBeGreaterThan(bibNumberSize('7001-3'));
        expect(bibNumberSize('7001-3')).toBeGreaterThan(bibNumberSize('10000-12'));
    });
});
