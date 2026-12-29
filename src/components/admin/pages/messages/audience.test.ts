import { describe, expect, it } from 'vitest';
import type { Draft } from './useDraft';
import { audienceOf, audienceWords, GROUPS, hasStopLink, personLink } from './audience';
import { leftOutWords } from './messageText';

const at = (search: string) => { const p = new URLSearchParams(search); return { get: (k: string) => p.get(k) ?? '', list: (k: string) => (p.get(k) ?? '').split(',').filter(Boolean) }; };
const draft: Draft = { mode: 'email', subject: '', message: '', phones: '', emails: '' };

describe('the groups for news', () => {
    it('asks the server for the people who asked to be told, and for everyone to invite', () => {
        expect(audienceOf(at('group=notify'), draft, null, 2027)).toEqual({ mode: 'email', targetEntity: 'notify', year: 2027 });
        expect(audienceOf(at('group=opening'), draft, null, 2027)).toEqual({ mode: 'email', targetEntity: 'opening', year: 2027 });
    });
    it('names them before sending, and links to no page', () => {
        expect(audienceWords(at('group=notify'))).toBe('People who asked to be told');
        expect(audienceWords(at('group=opening'))).toBe('Everyone: every email and phone number we have, without admins and people who unsubscribed');
        expect(personLink('opening', 'x', 2027)).toBeNull();
    });
    it('calls the old "Opening day" group Everyone', () => {
        expect(GROUPS.find(([g]) => g === 'opening')?.[1]).toBe('Everyone');
    });
    it('knows which groups get a stop link; riders do not', () => {
        expect(GROUPS.map(([g]) => g).filter(hasStopLink)).toEqual(['raffle', 'donors', 'notify', 'opening']);
    });
    it('says how many unsubscribed', () => {
        expect(leftOutWords(1, 'sms')).toBe('1 phone number left out: unsubscribed.');
        expect(leftOutWords(3, 'email')).toBe('3 emails left out: unsubscribed.');
        expect(leftOutWords(1200, 'both')).toBe('1,200 emails and phone numbers left out: unsubscribed.');
    });
});
