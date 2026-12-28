import { describe, expect, it } from 'vitest';
import { AREAS, accessWords, areaWords, can, canChange, pickOf, toggleArea, toggleJob, toggleSuper } from './access';

const ALL = AREAS.map(a => a.id);
const none = { role: 'admin' as const, areas: [], jobs: [] };

describe('can', () => {
    it('needs every area asked for; a super admin has them all', () => {
        expect(can({ role: 'admin', areas: ['bikes'] }, 'bikes')).toBe(true);
        expect(can({ role: 'admin', areas: ['bikes'] }, 'bikes', 'money')).toBe(false);
        expect(can({ role: 'super_admin', areas: [] }, 'bikes', 'money')).toBe(true);
        expect(can(null, 'bikes')).toBe(false);
        expect(can({ role: 'admin' }, 'bikes')).toBe(false);
    });
    it('someone who only looks changes nothing', () => {
        expect(can({ role: 'viewer', areas: ALL }, 'money')).toBe(true);
        expect(canChange({ role: 'viewer', areas: ALL }, 'money')).toBe(false);
        expect(canChange({ role: 'admin', areas: ['money'] }, 'money')).toBe(true);
        expect(canChange({ role: 'admin', areas: ['money'] }, 'messages')).toBe(false);
    });
});

describe('picking jobs and ticks', () => {
    it('two jobs tick the areas of both', () => {
        const both = toggleJob(toggleJob(none, 'Kit desk'), 'Bike desk');
        expect(both).toEqual({ role: 'admin', areas: ['checkin', 'bikes'], jobs: ['Kit desk', 'Bike desk'] });
    });
    it('a job picked again takes away only what no other picked job needs', () => {
        const two = toggleJob(toggleJob(none, 'Kit desk'), 'Registrations');
        expect(two.areas).toEqual(['checkin', 'registrations']);
        expect(toggleJob(two, 'Registrations')).toMatchObject({ areas: ['checkin'], jobs: ['Kit desk'] });
        expect(toggleJob(two, 'Kit desk')).toMatchObject({ areas: ['checkin', 'registrations'], jobs: ['Registrations'] });
    });
    it('a box ticked by hand stays; a job without one of its boxes is not picked any more', () => {
        const odd = toggleArea(toggleJob(none, 'Registrations'), 'events');
        expect(odd).toMatchObject({ areas: ['checkin', 'registrations', 'events'], jobs: ['Registrations'] });
        expect(toggleArea(odd, 'checkin')).toMatchObject({ areas: ['registrations', 'events'], jobs: [] });
    });
    it('super admin and a job do not go together', () => {
        const boss = toggleSuper(toggleJob(none, 'Kit desk'));
        expect(boss.role).toBe('super_admin');
        expect(toggleJob(boss, 'Kit desk')).toEqual({ role: 'admin', areas: ['checkin'], jobs: ['Kit desk'] });
        expect(toggleSuper(boss)).toMatchObject({ role: 'admin', areas: ['checkin'] });
    });
    it('opens an account with its job picked', () => {
        expect(pickOf({ role: 'admin', areas: ['checkin', 'registrations'] })).toMatchObject({ jobs: ['Registrations'] });
        expect(pickOf({ role: 'viewer', areas: ALL })).toMatchObject({ role: 'viewer', jobs: ['Everything'] });
        expect(pickOf({ role: 'admin', areas: ['checkin', 'bikes'] })).toMatchObject({ jobs: ['Kit desk', 'Bike desk'] });
        // They had everything as super admin: what they keep is chosen again.
        expect(pickOf({ role: 'super_admin', areas: ALL })).toEqual({ role: 'super_admin', areas: [], jobs: [] });
    });
});

describe('words', () => {
    it('the job when the ticks are exactly one, else the areas', () => {
        expect(accessWords('admin', ['checkin'])).toBe('Kit desk');
        expect(accessWords('admin', ['registrations', 'checkin'])).toBe('Registrations');
        expect(accessWords('admin', ['checkin', 'bikes'])).toBe('Kit check-in, Bikes');
        expect(accessWords('viewer', ALL)).toBe('Everything, can only look');
        expect(accessWords('super_admin', ALL)).toBe('Super admin');
        expect(accessWords('admin', [])).toBe('Nothing yet');
    });
    it('for the one invited: every area by name', () => {
        expect(areaWords('admin', ['checkin', 'bikes', 'money'])).toBe('Kit check-in, Bikes and Money');
        expect(areaWords('viewer', ['checkin'])).toBe('Kit check-in, to look at');
        expect(areaWords('super_admin', ALL)).toBe('everything, as a super admin');
    });
});
