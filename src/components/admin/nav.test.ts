import { describe, expect, it } from 'vitest';
import { AREAS, JOBS, type Area } from './access';
import { NAV_GROUPS, firstPage, mayOpen, menuFor } from './nav';

const as = (...areas: Area[]) => ({ role: 'admin', areas });
const pagesOf = (areas: Area[]) => menuFor(as(...areas)).flatMap(g => g.items.map(i => i.path));

describe('the menu', () => {
    it('shows each job its own pages', () => {
        const pages = Object.fromEntries(JOBS.map(j => [j.label, pagesOf(j.areas)]));
        expect(pages).toEqual({
            'Kit desk': ['checkin'],
            'Bike desk': ['checkin', 'bike-hires'],
            Registrations: ['', 'analytics', 'registrations', 'checkin', 'bibs', 'waitlist'],
            Money: ['', 'analytics', 'payments', 'raffle', 'donations'],
            Messages: ['', 'communications', 'sent', 'enquiries', 'referrals', 'feedback'],
            Everything: NAV_GROUPS.flatMap(g => g.items.map(i => i.path)).filter(p => p !== 'admins'),
        });
    });
    it('has no empty groups, and Admins only for a super admin', () => {
        expect(menuFor(as('checkin')).map(g => g.title)).toEqual(['Riders']);
        expect(menuFor({ role: 'super_admin', areas: [] }).at(-1)?.items.map(i => i.path)).toContain('admins');
        expect(mayOpen(as(...AREAS.map(a => a.id)), '/admin/admins')).toBe(false);
    });
});

describe('mayOpen', () => {
    it('covers pages below a page, filters and a slash at the end', () => {
        expect(mayOpen(as('registrations'), '/admin/registrations/RID-1?year=2027')).toBe(true);
        expect(mayOpen(as('checkin'), '/admin/registrations/RID-1')).toBe(false);
        expect(mayOpen(as('money'), '/admin/payments/?status=PAID')).toBe(true);
        expect(mayOpen(as('events'), '/admin')).toBe(true);
        expect(mayOpen(as('checkin'), '/admin?year=2027')).toBe(false);
        expect(mayOpen(null, '/admin/checkin')).toBe(false);
    });
});

it('the desks start on Check-in, the others on the Overview', () => {
    expect(firstPage(as('checkin'))).toBe('/admin/checkin');
    expect(firstPage(as('bikes'))).toBe('/admin/checkin');
    expect(firstPage(as('checkin', 'registrations'))).toBe('/admin');
    expect(firstPage(as('events'))).toBe('/admin');
});
