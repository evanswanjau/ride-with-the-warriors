import { describe, expect, it } from 'vitest';
import { changesFrom, editsFrom, eventFacts, formMistakes, formValues, fromLocalInput, toLocalInput } from './eventForm';
import { hasRole } from '../roles';

const event = {
    year: 2027, name: 'Ride With The Warriors 2027', date: '2027-05-09', location: null,
    registrationOpensAt: '2027-02-10T06:00:00.000Z', registrationClosesAt: null,
    raffleOpensAt: null, raffleClosesAt: null, feedbackOpensAt: null, feedbackClosesAt: null,
    rafflePrice: 1000, bikeHirePrice: 1500, bikeStock: null, riderCap: 2000,
};

describe('event form', () => {
    it('round-trips an event through the form', () => {
        const v = formValues(event);
        expect(v).toMatchObject({ riderCap: '2000', bikeStock: '', location: '' });
        expect(changesFrom(v)).toEqual({
            name: event.name, date: '2027-05-09', location: null, rafflePrice: 1000, bikeHirePrice: 1500, bikeStock: null, riderCap: 2000, remindersOn: true, announcementsOn: false,
            registrationOpensAt: '2027-02-10T06:00:00.000Z', registrationClosesAt: null, raffleOpensAt: null, raffleClosesAt: null,
            feedbackOpensAt: null, feedbackClosesAt: null,
        });
    });

    it('turns the automatic reminders off, and sends nothing else', () => {
        const v = formValues({ ...event, remindersOn: true });
        expect(editsFrom(v, { ...v, reminders: 'off' })).toEqual({ remindersOn: false });
        expect(editsFrom(v, v)).toEqual({});
        expect(eventFacts({ ...event, remindersOn: false })).toContainEqual(['Automatic reminders', 'Off']);
    });

    it('sends the announcements switch only when it was changed; a server without it means off', () => {
        const v = formValues(event);
        expect(v.announcements).toBe('off');
        expect(editsFrom(v, { ...v, announcements: 'on' })).toEqual({ announcementsOn: true });
        expect(editsFrom(v, { ...v, name: 'New' })).toEqual({ name: 'New' });
        expect(formValues({ ...event, announcementsOn: true }).announcements).toBe('on');
        expect(eventFacts(event)).toContainEqual(['Automatic announcements', 'Off']);
        expect(eventFacts({ ...event, year: 2026 }).map(([label]) => label)).not.toContain('Automatic announcements');
    });

    it('keeps local date-times exact', () => {
        expect(fromLocalInput(toLocalInput('2027-04-09T20:59:00.000Z'))).toBe('2027-04-09T20:59:00.000Z');
        expect(toLocalInput(null)).toBe('');
        expect(fromLocalInput('')).toBeNull();
    });

    it('flags bad values', () => {
        const v = formValues(event);
        expect(formMistakes(v)).toEqual({});
        expect(formMistakes({ ...v, name: ' ' }).name).toMatch(/name/);
        expect(formMistakes({ ...v, riderCap: '0' }).riderCap).toMatch(/Rider limit/);
        expect(formMistakes({ ...v, rafflePrice: '9.5' }).rafflePrice).toMatch(/Raffle price/);
        expect(formMistakes({ ...v, registrationClosesAt: '2027-01-01T00:00' }).registrationClosesAt).toMatch(/Registration cannot close before it opens/);
        // Opened and closed in the same minute.
        expect(formMistakes({ ...v, feedbackOpensAt: '2027-05-10T09:30', feedbackClosesAt: '2027-05-10T09:30' })).toEqual({});
    });
});

describe('hasRole', () => {
    it('ranks viewer < admin < super_admin; unknown counts as viewer', () => {
        expect(hasRole({ role: 'super_admin' }, 'super_admin')).toBe(true);
        expect(hasRole({ role: 'admin' }, 'super_admin')).toBe(false);
        expect(hasRole({ role: 'admin' }, 'admin')).toBe(true);
        expect(hasRole({ role: 'owner' }, 'admin')).toBe(false);
        expect(hasRole(null, 'viewer')).toBe(true);
    });
});
