import { describe, expect, it } from 'vitest';
import type { AdminEvent } from '../../../adminTypes';
import { amounts, closeWords, openWords, peopleWords, sentOf, switchWords, thanksBlocked, whenWords, type Sent } from './announcementWords';
import { formValues, toLocalInput } from './eventForm';

const NOW = new Date('2027-01-11T10:00:00+03:00');
const NIGHT = new Date('2027-01-11T21:00:00+03:00');
const ago = (days: number) => new Date(NOW.getTime() - days * 86_400_000).toISOString();
const NONE: Sent = { opening: false, fewPlaces: false };
const HELD = 'If some messages were held back, they go out straight away.';
const UNKNOWN: Sent = { opening: null, fewPlaces: null };

const event = (over: Partial<AdminEvent> = {}): AdminEvent => ({
    year: 2027, name: 'RWTW 2027', current: true, date: '2027-05-09', location: null, registrationOpensAt: ago(1), registrationClosesAt: null,
    raffleOpensAt: null, raffleClosesAt: null, feedbackOpensAt: null, feedbackClosesAt: null, rafflePrice: 1000, bikeHirePrice: 1500, bikeStock: null, riderCap: 2000,
    announcementsOn: false, ...over,
});
const turn = (e: AdminEvent, announcements: string, sent = NONE, now = NOW) => switchWords(e, { ...formValues(e), announcements }, sent, now);
const OPENING = 'The opening-day message goes out to everyone in about 15 minutes.';

describe('what saving the event form says about announcements', () => {
    it('warns when turning them on sends the opening-day message', () => {
        expect(turn(event(), 'on')).toBe(OPENING);
        expect(turn(event({ registrationOpensAt: ago(2.9) }), 'on')).toBe(OPENING);
        expect(turn(event(), 'on', UNKNOWN)).toBe(`If it has not gone out yet, the opening-day message goes out to everyone in about 15 minutes. ${HELD}`);
        expect(turn(event(), 'on', NONE, NIGHT)).toBe(`${OPENING} Messages only go out between 08:00 and 19:00, so it waits until 08:00.`);
    });
    it('does not promise the opening-day message when it will not go', () => {
        for (const text of [
            turn(event({ registrationOpensAt: ago(3.1) }), 'on'),
            turn(event({ registrationOpensAt: ago(9) }), 'on', { opening: ago(8), fewPlaces: false }),
        ]) {
            expect(text).toMatch(/^The “few places left” message goes out to everyone without a place once 80%/);
            expect(text).toContain('it goes out in about 15 minutes');
            expect(text).not.toContain('opening-day');
        }
        expect(turn(event({ registrationOpensAt: ago(9) }), 'on', { opening: ago(8), fewPlaces: ago(4) })).toBeNull();
        for (const e of [event({ registrationOpensAt: null }), event({ registrationClosesAt: ago(0.5) }), event({ current: false })]) expect(turn(e, 'on')).toMatch(/^The site sends the opening-day message to everyone 15 minutes after registration opens/);
        expect(turn(event({ date: '2027-01-09' }), 'on')).toBe('The ride is over, so nothing goes out by itself.');
    });
    it('warns too when they are on already and new dates or a lower limit set one off', () => {
        const on = event({ announcementsOn: true, registrationOpensAt: null });
        expect(switchWords(on, { ...formValues(on), registrationOpensAt: toLocalInput(ago(0.1)) }, NONE, NOW)).toBe(OPENING);
        const later = event({ announcementsOn: true, registrationOpensAt: ago(20) });
        const v = formValues(later);
        expect(switchWords(later, { ...v, riderCap: '200' }, NONE, NOW)).toContain('few places left');
        expect(switchWords(later, { ...v, registrationClosesAt: toLocalInput(ago(-5)) }, NONE, NOW)).toContain('few places left');
        expect(switchWords(later, { ...v, riderCap: '2500', name: 'New' }, NONE, NOW)).toBeNull();
        expect(switchWords(later, { ...v, registrationClosesAt: toLocalInput(ago(-30)) }, NONE, NOW)).toBeNull();
    });
    it('says that messages held back go out at once when it is switched on again', () => {
        const opened = event({ registrationOpensAt: ago(2) });
        expect(turn(opened, 'on', { opening: ago(1.9), fewPlaces: ago(1) })).toBe(HELD);
        expect(turn(opened, 'on', { opening: ago(1.9), fewPlaces: false })).toMatch(/^The “few places left” message.*about 15 minutes\. If some messages were held back, they go out straight away\.$/);
        expect(turn(opened, 'on', { opening: ago(1.9), fewPlaces: ago(1) }, NIGHT)).toBe('If some messages were held back, they wait until 08:00.');
        // Over 3 days old by the morning.
        expect(turn(opened, 'on', { opening: ago(2.6), fewPlaces: ago(2.6) }, NIGHT)).toBeNull();
        // "Few places left" waits until the closing day, when there is one.
        expect(turn(event({ registrationOpensAt: ago(30), registrationClosesAt: ago(-20) }), 'on', { opening: ago(29), fewPlaces: ago(6) })).toBe(HELD);
        // The ride is over: never again.
        expect(turn(event({ date: '2027-01-09' }), 'on', { opening: ago(1), fewPlaces: ago(1) })).not.toContain('held back');
    });
    it('says it too when new dates open registration again, and only then', () => {
        const shut = event({ announcementsOn: true, registrationOpensAt: ago(2), registrationClosesAt: ago(0.5) });
        const v = formValues(shut);
        const sent = { opening: ago(1.9), fewPlaces: ago(1) };
        expect(switchWords(shut, { ...v, registrationClosesAt: '' }, sent, NOW)).toBe(HELD);
        expect(switchWords(shut, { ...v, name: 'New' }, sent, NOW)).toBeNull();
        expect(switchWords(shut, { ...v, registrationOpensAt: toLocalInput(ago(-1)), registrationClosesAt: '' }, sent, NOW)).toBe('If some messages were held back, they go out when registration opens.');
        const open = event({ announcementsOn: true });
        expect(switchWords(open, { ...formValues(open), name: 'New' }, sent, NOW)).toBeNull();
    });
    it('does not promise a message again that has gone, while registration is closed', () => {
        const shut = event({ registrationClosesAt: ago(0.5) });
        const text = turn(shut, 'on', { opening: ago(9), fewPlaces: false });
        expect(text).toMatch(/^The “few places left” message/);
        expect(text).not.toContain('15 minutes');
    });
    it('looks at the 3 days when the message would really go', () => {
        // Opened Friday 06:00. On Sunday 20:00 there is still time before Monday 06:00, but not at 08:00.
        const e = event({ registrationOpensAt: '2027-01-08T06:00:00+03:00' });
        const sunday = new Date('2027-01-10T20:00:00+03:00');
        expect(turn(e, 'on', NONE, sunday)).not.toContain('opening-day');
        expect(whenWords('opening', null, e, sunday)).toBe('Did not go out: it can only go within 3 days after registration opens');
        expect(turn(event({ registrationOpensAt: '2027-01-08T09:00:00+03:00' }), 'on', NONE, sunday)).toContain(OPENING);
        // Registration closes before the morning.
        expect(turn(event({ registrationClosesAt: '2027-01-12T00:00:00+03:00' }), 'on', NONE, NIGHT)).toBeNull();
    });
    it('never says that "thank you" is held back', () => {
        expect(turn(event({ announcementsOn: true, date: '2027-01-09' }), 'off')).toBe('This does not stop “Thank you”.');
    });
    it('looks ahead when registration opens by itself later', () => {
        const day = '2027-01-20T10:00:00+03:00';
        const night = '2027-01-20T00:00:00+03:00';
        const NOTE = ' Messages only go out between 08:00 and 19:00, so it waits until 08:00.';
        const LATER = 'The opening-day message goes out to everyone 15 minutes after registration opens.';
        const HELD_LATER = 'If some messages were held back, they go out when registration opens.';
        const on = event({ announcementsOn: true, registrationOpensAt: null });
        const opens = (at: string, sent: Sent) => switchWords(on, { ...formValues(on), registrationOpensAt: toLocalInput(at) }, sent, NOW);
        expect(opens(day, NONE)).toBe(LATER);
        expect(opens(night, NONE)).toBe(LATER + NOTE);
        expect(opens(day, UNKNOWN)).toBe(`If it has not gone out yet, the opening-day message goes out to everyone 15 minutes after registration opens. ${HELD_LATER}`);
        expect(opens(day, { opening: ago(20), fewPlaces: ago(15) })).toBeNull();
        expect(opens('2027-01-12T00:00:00+03:00', { opening: ago(1), fewPlaces: false })).toBe('If some messages were held back, they wait until 08:00 after registration opens.');
        expect(turn(event({ registrationOpensAt: night }), 'on')).toMatch(/Each goes out only once\. Messages only go out between 08:00 and 19:00, so it waits until 08:00\.$/);
    });
    it('names only what "few places left" can wait for', () => {
        const sent = { opening: ago(20), fewPlaces: false } as const;
        const few = (over: Partial<AdminEvent>) => turn(event({ registrationOpensAt: ago(21), ...over }), 'on', sent);
        expect(few({})).toMatch(/without a place once 80% of the places are taken\. If/);
        expect(few({ riderCap: null, registrationClosesAt: ago(-30) })).toMatch(/without a place a week before registration closes\. If/);
        expect(few({ registrationClosesAt: ago(-30) })).toContain('once 80% of the places are taken, or a week before registration closes. If');
        expect(few({ riderCap: null })).toBeNull();
    });
    it('says what off means, and nothing when nothing changed or for another year', () => {
        expect(turn(event({ announcementsOn: true }), 'off')).toMatch(/^Nobody is told/);
        expect(turn(event(), 'off')).toBeNull();
        expect(turn(event({ announcementsOn: true }), 'on')).toBeNull();
        expect(turn(event({ year: 2028 }), 'on')).toBeNull();
    });
});

describe('the Open registration window', () => {
    it('says who is told', () => {
        const on = event({ announcementsOn: true, registrationOpensAt: null });
        expect(openWords(on, NONE, NOW)).toBe('The opening-day message goes out after 15 minutes.');
        expect(openWords(on, NONE, NIGHT)).toBe('The opening-day message goes out after 15 minutes. Messages only go out between 08:00 and 19:00, so it waits until 08:00.');
        expect(openWords(on, UNKNOWN, NOW)).toBe(`The opening-day message goes out after 15 minutes, if it has not gone out yet. ${HELD}`);
        expect(openWords(on, { opening: ago(9), fewPlaces: ago(4) }, NOW)).toBe('The opening-day message has already gone out.');
        expect(openWords(on, { opening: ago(1), fewPlaces: ago(1) }, NOW)).toBe(`The opening-day message has already gone out. ${HELD}`);
        expect(openWords(on, { opening: ago(1), fewPlaces: ago(1) }, NIGHT)).toBe('The opening-day message has already gone out. If some messages were held back, they wait until 08:00.');
        expect(openWords(event({ announcementsOn: true, date: '2027-01-09' }), NONE, NOW)).toBe('The ride is over, so nobody is told.');
        expect(openWords(on, { opening: ago(9), fewPlaces: false }, NOW)).toMatch(/^The opening-day message has already gone out\. The “few places left” message/);
        expect(openWords(event({ announcementsOn: undefined }), NONE, NOW)).toBe('Announcements are off, so nobody is told.');
        expect(openWords(event({ year: 2028, announcementsOn: true }), NONE, NOW)).toBeNull();
    });
});

describe('the Close registration window', () => {
    it('says that waiting announcements are held back too', () => {
        expect(closeWords(event({ announcementsOn: true }), NOW)).toBe('Announcements that are still waiting are held back too.');
        expect(closeWords(event(), NOW)).toBeNull();
        expect(closeWords(event({ announcementsOn: true, year: 2028 }), NOW)).toBeNull();
        expect(closeWords(event({ announcementsOn: true, date: '2027-01-09' }), NOW)).toBeNull();
    });
});

describe('the rows of the panel', () => {
    const on = event({ announcementsOn: true, registrationClosesAt: ago(-60) });
    it('say 08:00 when the opening message waits for the morning', () => {
        const opened = (registrationOpensAt: string, over: Partial<AdminEvent> = {}) => event({ announcementsOn: true, registrationOpensAt, ...over });
        expect(whenWords('opening', null, opened('2027-01-11T20:30:00+03:00'), NIGHT)).toBe('At 08:00');
        expect(whenWords('opening', null, opened('2027-01-11T18:50:00+03:00'), new Date('2027-01-11T18:55:00+03:00'))).toBe('At 08:00');
        // Any change starts the 15 minutes again.
        expect(whenWords('opening', null, opened('2027-01-11T10:00:00+03:00', { updatedAt: '2027-01-11T18:50:00+03:00' }), new Date('2027-01-11T18:55:00+03:00'))).toBe('At 08:00');
        expect(whenWords('opening', null, opened('2027-01-20T00:00:00+03:00'), NOW)).toBe('At 08:00 after registration opens');
        expect(whenWords('opening', null, opened(NOW.toISOString()), NOW)).toBe('15 minutes after registration opens');
    });
    it('leave out a rider limit or closing time that is not set', () => {
        const few = (over: Partial<AdminEvent>) => whenWords('fewPlaces', null, event(over), NOW);
        expect(few({ announcementsOn: true })).toBe('At 80% of the rider limit');
        expect(few({ announcementsOn: true, riderCap: null, registrationClosesAt: ago(-60) })).toBe('7 days before closing');
        expect(few({ announcementsOn: true, riderCap: null })).toBe('Cannot go out: there is no rider limit and no closing time');
        expect(few({})).toBe('Off. If you switch it on: at 80% of the rider limit');
        expect(few({ riderCap: null })).toBe('Off, and it cannot go out without a rider limit or a closing time');
    });
    it('say when each goes out, clearly off when off', () => {
        expect(whenWords('opening', null, on, NOW)).toBe('15 minutes after registration opens');
        expect(whenWords('fewPlaces', null, on, NOW)).toBe('At 80% of the rider limit, or 7 days before closing');
        expect(whenWords('thanks', null, event(), NOW)).toBe('When you press Send, after the ride');
        expect(whenWords('opening', null, event({ registrationOpensAt: null }), NOW)).toBe('Off. If you switch it on: 15 minutes after registration opens');
        expect(whenWords('opening', null, event(), NOW)).toBe('Off. If you switch it on: in about 15 minutes');
        expect(whenWords('opening', null, event(), NIGHT)).toBe('Off. If you switch it on: at 08:00');
        expect(whenWords('fewPlaces', null, event({ announcementsOn: undefined, registrationClosesAt: ago(-60) }), NOW)).toBe('Off. If you switch it on: at 80% of the rider limit, or 7 days before closing');
    });
    it('say when it went, or that it did not', () => {
        expect(whenWords('opening', '2027-01-11T07:00:00.000Z', on, NOW)).toMatch(/^Started going out 11 Jan.*10:00 AM$/);
        expect(whenWords('thanks', '2027-05-10T18:05:00.000Z', on, NOW)).toMatch(/^Queued 10 May.*9:05 PM$/);
        expect(whenWords('opening', null, event({ announcementsOn: true, registrationOpensAt: ago(4) }), NOW)).toBe('Did not go out: it can only go within 3 days after registration opens');
        expect(whenWords('fewPlaces', null, event({ announcementsOn: true, date: '2027-01-09' }), NOW)).toBe('Did not go out: the ride is over');
        const shut = { registrationClosesAt: ago(0.5) };
        expect(whenWords('fewPlaces', null, event({ announcementsOn: true, ...shut }), NOW)).toBe('Cannot go out while registration is closed');
        expect(whenWords('fewPlaces', null, event(shut), NOW)).toBe('Off, and it cannot go out while registration is closed');
        expect(whenWords('fewPlaces', null, event({ announcementsOn: true, registrationOpensAt: ago(-5), registrationClosesAt: ago(-60) }), NOW)).toBe('At 80% of the rider limit, or 7 days before closing');
        expect(whenWords('opening', null, event({ announcementsOn: true, ...shut }), NOW)).toBe('15 minutes after registration opens');
    });
    it('count emails and SMS', () => {
        expect(amounts(1, 1)).toBe('1 email and 1 SMS');
        expect(amounts(1200, 0)).toBe('1,200 emails');
        expect(amounts(0, 0)).toBe('nobody');
        expect(peopleWords({ kind: 'thanks', sentAt: null, emails: 0, sms: 0 }, on, NOW)).toBe('Nobody would get it now');
        expect(peopleWords({ kind: 'opening', sentAt: null, emails: 4, sms: 3 }, on, NOW)).toBe('4 emails and 3 SMS if it went out now');
        // The server's numbers are about now, not about who got it.
        expect(peopleWords({ kind: 'opening', sentAt: '2027-01-11T07:00:00.000Z', emails: 4, sms: 3 }, on, NOW)).toBeNull();
        // One that cannot go has no number.
        expect(peopleWords({ kind: 'fewPlaces', sentAt: null, emails: 4, sms: 3 }, event({ registrationClosesAt: ago(0.5) }), NOW)).toBeNull();
    });
    it('knows what has gone, also when it could not be asked', () => {
        expect(sentOf(null)).toEqual(UNKNOWN);
        expect(sentOf({ on: true, items: [{ kind: 'opening', sentAt: ago(1), emails: 1, sms: 1 }, { kind: 'fewPlaces', sentAt: null, emails: 1, sms: 1 }] })).toEqual({ opening: ago(1), fewPlaces: false });
    });
});

describe('sending "thank you"', () => {
    const item = { kind: 'thanks' as const, sentAt: null, emails: 2, sms: 1 };
    it('waits until the ride day is over, as the server counts it', () => {
        expect(thanksBlocked(event(), item, NOW)).toBe('You can send it after the ride day, 9 May 2027.');
        expect(thanksBlocked(event(), item, new Date('2027-05-09T23:59:59Z'))).not.toBeNull();
        expect(thanksBlocked(event(), item, new Date('2027-05-10T00:00:00Z'))).toBeNull();
        expect(thanksBlocked(event({ date: null }), item, NOW)).toBe('Set the ride day first.');
    });
    it('is not possible with nobody to send to: it would count as sent', () => {
        expect(thanksBlocked(event(), { ...item, emails: 0, sms: 0 }, new Date('2027-05-11T00:00:00Z'))).toBe('There is nobody to send it to.');
    });
});
