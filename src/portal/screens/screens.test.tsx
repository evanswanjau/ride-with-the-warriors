import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

const portal = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('../PortalData', () => ({ usePortalData: () => portal.value }));
vi.mock('../../hooks/useCurrentEvent', () => ({ useCurrentEvent: () => ({ event: { year: 2027 } }) }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ account: { firstName: 'Amina', phone: '254712345678' }, apiFetch: vi.fn() }) }));

import { NEXT_EVENT } from '../event';
import { teamWithCancelled, testEntry, testRider } from '../testEntries';
import type { Entry, History } from '../types';
import EntriesScreen from './EntriesScreen';
import EntryScreen from './EntryScreen';
import HomeScreen from './HomeScreen';
import RiderScreen from './RiderScreen';
import RidersScreen from './RidersScreen';
import TicketsScreen from './TicketsScreen';

function show(path: string, registrations: Entry[], more: Record<string, unknown> = {}) {
    const history: History = { year: NEXT_EVENT.year, years: [NEXT_EVENT.year], registrations, raffleTickets: [], donations: [] };
    portal.value = { history, draft: null, year: history.year, loading: false, error: '', offline: false, setYear: vi.fn(), reload: vi.fn(), ...more };
    return renderToStaticMarkup(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/account" element={<HomeScreen />} />
                <Route path="/account/entries" element={<EntriesScreen />} />
                <Route path="/account/entries/:groupId" element={<EntryScreen />} />
                <Route path="/account/tickets" element={<TicketsScreen />} />
                <Route path="/account/riders" element={<RidersScreen />} />
                <Route path="/account/riders/:riderId" element={<RiderScreen />} />
            </Routes>
        </MemoryRouter>,
    );
}

describe('a cancelled rider in the account', () => {
    it('has no bib, check-in code or bike hire on the entry page', () => {
        const page = show('/account/entries/g-1', [teamWithCancelled()]);
        expect(page).toContain('Check-in QR code for Amina Wanjiru');
        expect(page).not.toContain('Check-in QR code for Brian Otieno');
        expect(page).not.toContain('1002');
        expect(page).toContain('Cancelled');
        expect(page.match(/Hire a bike/g)).toHaveLength(1);
    });

    it('is shown as cancelled, without a bib, on the entry card and is not counted', () => {
        const page = show('/account/entries', [teamWithCancelled()]);
        expect(page).toContain('1 entry · 1 rider · KES 3,500 paid');
        expect(page).toContain('Brian Otieno');
        expect(page).toContain('Cancelled');
        expect(page).not.toContain('1002');
    });

    it('has no bib on their own page or in the list of riders', () => {
        const page = show('/account/riders/r2', [teamWithCancelled()]);
        expect(page).toContain('Cancelled');
        expect(page).not.toContain('1002');
        expect(show('/account/riders', [teamWithCancelled()])).toContain('Cancelled');
    });

    it('a member taken off a team sees a cancelled entry, not a bib or a payment', () => {
        const member = testEntry({ role: 'participant', type: 'team', teamName: 'Rift Riders', status: 'UNPAID', splitStartedAt: '2026-12-10T05:00:00Z', riders: [testRider({ status: 'CANCELLED' })] });
        const page = show('/account/entries/g-1', [member]);
        expect(page).toContain('Cancelled');
        expect(page).not.toMatch(/Pay your share|Your share is paid|1001/);
        expect(show('/account', [member])).toContain('You have no entries yet');
    });
});

describe('removing unpaid raffle tickets', () => {
    const tickets = (year: number, ...status: string[]) => ({
        history: { year, years: [year], registrations: [], donations: [], raffleTickets: status.map((s, i) => ({ id: `t${i}`, ticketNumber: null, status: s, createdAt: '2026-12-01T00:00:00Z' })) },
        year,
    });

    it('is offered beside paying, for the current event', () => {
        const page = show('/account/tickets', [], tickets(2027, 'UNPAID', 'UNPAID', 'PAID'));
        expect(page).toContain('Pay for 2 tickets');
        expect(page).toContain('Remove 2 unpaid tickets');
    });

    it('is not offered for another year, or with nothing unpaid', () => {
        expect(show('/account/tickets', [], tickets(2026, 'UNPAID'))).not.toMatch(/Remove/);
        expect(show('/account/tickets', [], tickets(2027, 'PAID'))).not.toMatch(/Remove/);
    });
});

describe('leaving a team', () => {
    const SPLIT = '2026-12-10T05:00:00Z';
    const member = (over: Partial<Entry> = {}) => testEntry({ role: 'participant', type: 'team', teamName: 'Rift Riders', status: 'UNPAID', registrationGroupId: 'grp-1', riders: [testRider({ status: 'UNPAID', bibNumber: null })], ...over });
    const captain = (over: Partial<Entry> = {}) => member({ role: 'owner', splitStartedAt: SPLIT, riders: [testRider({ status: 'UNPAID' }), testRider({ id: 'r2', status: 'UNPAID' })], ...over });
    const page = (e: Entry, more = {}) => show('/account/entries/g-1', [e], more);

    it('is offered to a member who has not paid', () => {
        expect(page(member())).toContain('Leave team');
        expect(page(member({ splitStartedAt: SPLIT }))).toContain('Leave team');
    });

    it('is not offered once paid or cancelled, for a past year, or outside a team', () => {
        expect(page(member({ status: 'PAID' }))).not.toContain('Leave team');
        expect(page(member({ riders: [testRider({ status: 'CANCELLED' })] }))).not.toContain('Leave team');
        expect(page(member({ eventYear: NEXT_EVENT.year - 1 }))).not.toContain('Leave team');
        expect(page(member({ type: 'family' }))).not.toContain('Leave team');
    });

    it('a captain may give up a team paying rider by rider while nobody has paid', () => {
        expect(page(captain())).toContain('Give up this team');
        expect(page(captain({ riders: [testRider({ status: 'PAID' }), testRider({ id: 'r2', status: 'UNPAID' })] }))).not.toContain('Give up this team');
        expect(page(captain({ splitStartedAt: null }))).not.toContain('Give up this team');
    });

    it('is not offered for an open draft of their own', () => {
        const draft = { id: 'grp-1', ready: true, isMilitary: false, pricing: null, riders: [] };
        expect(page(captain(), { draft })).not.toContain('Give up this team');
    });
});
