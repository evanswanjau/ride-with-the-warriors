import { describe, expect, it, vi } from 'vitest';

// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

import { parseCsvRecipients } from './csvRecipients';
import { bibsFileName } from './generateBibs';
import { sliceRange } from '../ui/chartRange';

describe('parseCsvRecipients', () => {
    it('reads firstName and email, skipping bad rows', () => {
        const { recipients, errors } = parseCsvRecipients('First Name,Email,Phone\n"Doe, Jane",JANE@x.org,0712\n,missing\nBob,not-an-email');
        expect(recipients).toEqual([{ firstName: 'Doe, Jane', lastName: undefined, email: 'jane@x.org', phone: '0712' }]);
        expect(errors).toHaveLength(2);
    });

    it('needs an email column', () => {
        expect(parseCsvRecipients('name\nJane').errors[0]).toMatch(/email/);
    });
});

describe('bibsFileName', () => {
    it('names the PDF after the filters', () => {
        expect(bibsFileName('PAID', 'Under 18')).toMatch(/^RWTW_Bibs_Under_18_Paid_\d{4}-\d{2}-\d{2}\.pdf$/);
        expect(bibsFileName('', '')).toMatch(/^RWTW_Bibs_All_/);
    });
});

describe('sliceRange', () => {
    const day = (i: number, registrations = 1) => ({ day: `d${i}`, revenue: 0, registrations, paid: 0, unpaid: 0, cancelled: 0 });

    it('keeps the last 7 or 30 days, or every day since the first registration', () => {
        const days = Array.from({ length: 180 }, (_, i) => day(i, i < 100 ? 0 : 1));
        expect(sliceRange(days, '7d')).toHaveLength(7);
        expect(sliceRange(days, '30d')[0].day).toBe('d150');
        expect(sliceRange(days, 'all')[0].day).toBe('d100');
        expect(sliceRange([day(1, 0)], 'all')).toEqual([]);
        expect(sliceRange(undefined, '7d')).toEqual([]);
    });
});
