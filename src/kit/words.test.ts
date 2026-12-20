import { describe, expect, it } from 'vitest';
import { findBannedWords } from './words';

describe('findBannedWords', () => {
    it('passes the 2027 headline', () => {
        expect(findBannedWords('Ride for the warrior within')).toEqual([]);
    });

    it('finds care and military words, in list order', () => {
        expect(findBannedWords('Our mission: recovery')).toEqual(['recovery', 'mission']);
    });

    it('matches whole words only, any case', () => {
        expect(findBannedWords('Commandment of HEALTH')).toEqual([]);
        expect(findBannedWords('THERAPY sessions')).toEqual(['therapy']);
    });

    it('flags 2026 and "last year" on 2027 pages', () => {
        expect(findBannedWords('Photos from 2026')).toEqual(['2026']);
        expect(findBannedWords('Like last year, we ride')).toEqual(['last year']);
    });

    it('allows past years on past-edition pages', () => {
        expect(findBannedWords('Photos from 2026', { page2027: false })).toEqual([]);
        expect(findBannedWords('2026 mission', { page2027: false })).toEqual(['mission']);
    });
});
