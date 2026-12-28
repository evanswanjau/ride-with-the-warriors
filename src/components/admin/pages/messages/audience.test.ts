import { describe, expect, it } from 'vitest';
import type { Draft } from './useDraft';
import { audienceOf, audienceWords, personLink } from './audience';

const at = (search: string) => { const p = new URLSearchParams(search); return { get: (k: string) => p.get(k) ?? '', list: (k: string) => (p.get(k) ?? '').split(',').filter(Boolean) }; };
const draft: Draft = { mode: 'email', subject: '', message: '', phones: '', emails: '' };

describe('the groups for opening day', () => {
    it('asks the server for the people who asked to be told, and for everyone to invite', () => {
        expect(audienceOf(at('group=notify'), draft, null, 2027)).toEqual({ mode: 'email', targetEntity: 'notify', year: 2027 });
        expect(audienceOf(at('group=opening'), draft, null, 2027)).toEqual({ mode: 'email', targetEntity: 'opening', year: 2027 });
    });
    it('names them before sending, and links to no page', () => {
        expect(audienceWords(at('group=notify'))).toBe('People who asked to be told');
        expect(audienceWords(at('group=opening'))).toBe('Last year’s riders who have not entered yet, and people who asked to be told');
        expect(personLink('opening', 'x', 2027)).toBeNull();
    });
});
