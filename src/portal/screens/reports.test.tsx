import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

const portal = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));
vi.mock('../PortalData', () => ({ usePortalData: () => portal.value }));
vi.mock('../../hooks/useCurrentEvent', () => ({ useCurrentEvent: () => ({ event: { year: 2027 } }) }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ account: { firstName: 'Amina', phone: '254712345678' }, apiFetch: vi.fn() }) }));

import type { RiderReport } from '../../publicApi';
import { nextAction } from '../EntryCard';
import { NEXT_EVENT } from '../event';
import { testEntry, testRider } from '../testEntries';
import type { Entry, History } from '../types';
import EntryScreen from './EntryScreen';
import HomeScreen from './HomeScreen';
import TicketsScreen from './TicketsScreen';

const LINK = 'I paid, but got no confirmation</button>';
const SENT = 'Do not pay again. We will confirm once we have checked.';
const OPEN: RiderReport = { status: 'OPEN', reason: null, createdAt: '2026-12-28T09:00:00Z' };
const REJECTED: RiderReport = { ...OPEN, status: 'REJECTED', reason: 'That code is not on the statement.' };
const SPLIT = '2026-12-10T05:00:00Z';

function show(path: string, over: Partial<History>) {
    const history: History = { year: NEXT_EVENT.year, years: [NEXT_EVENT.year], registrations: [], raffleTickets: [], donations: [], ...over };
    portal.value = { history, draft: null, registeredNext: true, year: history.year, loading: false, error: '', offline: false, setYear: vi.fn(), reload: vi.fn() };
    return renderToStaticMarkup(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/account" element={<HomeScreen />} />
                <Route path="/account/entries/:groupId" element={<EntryScreen />} />
                <Route path="/account/tickets" element={<TicketsScreen />} />
            </Routes>
        </MemoryRouter>,
    );
}
const entryPage = (e: Entry) => show('/account/entries/g-1', { registrations: [e] });
const unpaid = (over: Partial<Entry> = {}) => testEntry({ status: 'UNPAID', riders: [testRider({ status: 'UNPAID', bibNumber: null })], ...over });
const team = (over: Partial<Entry> = {}) => unpaid({
    type: 'team', teamName: 'Rift Riders', registrationGroupId: 'grp-1', splitStartedAt: SPLIT,
    riders: [testRider({ status: 'UNPAID', bibNumber: null }), testRider({ id: 'r2', firstName: 'Brian', lastName: 'Otieno', status: 'UNPAID', bibNumber: null })], ...over,
});

describe('an unpaid entry', () => {
    it('has the link beside paying', () => {
        const page = entryPage(unpaid());
        expect(page).toContain('Pay KES 3,500');
        expect(page).toContain(LINK);
    });

    it('says not to pay again while a report is open, everywhere', () => {
        const e = unpaid({ paymentReport: OPEN });
        const page = entryPage(e);
        expect(page).toContain(SENT);
        expect(page).not.toMatch(/Pay KES|\/payment\/|Hire a bike/);
        expect(page).not.toContain(LINK);
        expect(nextAction(e)).toMatchObject({ label: 'View entry', primary: false });
        expect(show('/account', { registrations: [e] })).not.toContain('waiting for payment');
    });

    it('shows why a report was turned down, and lets the rider pay or send another', () => {
        const page = entryPage(unpaid({ paymentReport: REJECTED }));
        expect(page).toContain('That code is not on the statement.');
        expect(page).toContain('Pay KES 3,500');
        expect(page).toContain(LINK);
    });

    it('has no link once it is paid or the ride is over', () => {
        expect(entryPage(testEntry())).not.toContain(LINK);
        expect(entryPage(unpaid({ eventYear: NEXT_EVENT.year - 1 }))).not.toContain(LINK);
    });
});

describe('a team paying rider by rider', () => {
    it('a report is for one rider: the captain can still pay for the others', () => {
        const [amina, brian] = team().riders;
        const page = entryPage(team({ riders: [{ ...amina, paymentReport: OPEN }, brian] }));
        expect(page).toContain(SENT);
        expect(page).not.toContain('/payment/r1');
        expect(page).toContain('/payment/r2');
        expect(page).toContain(`${'I paid, but got no confirmation'}: Brian Otieno`);
        expect(page).not.toContain('Give up this team');
    });

    it('a rider reports their own share', () => {
        const mine = (report?: RiderReport) => team({ role: 'participant', riders: [testRider({ status: 'UNPAID', bibNumber: null, paymentReport: report })] });
        expect(entryPage(mine())).toContain(LINK);
        expect(entryPage(mine(OPEN))).not.toContain('Pay your share');
        expect(nextAction(mine(OPEN)).label).toBe('View entry');
    });
});

it('a hire bike being checked is not asked for again', () => {
    const bike = (paymentReport: RiderReport | null) => testEntry({ riders: [testRider({ bikeHire: { id: 'b1', status: 'PENDING', amount: 1500, paymentReport } })] });
    expect(entryPage(bike(null))).toContain(LINK);
    expect(nextAction(bike(null)).label).toBe('Pay for bike hire');
    expect(entryPage(bike(OPEN))).toContain(SENT);
    expect(entryPage(bike(OPEN))).not.toContain('Pay KES 1,500');
    expect(nextAction(bike(OPEN)).label).toBe('Show bib');
});

describe('raffle tickets and donations', () => {
    const ticket = (paymentReport: RiderReport | null) => ({ id: 't1', ticketNumber: null, status: 'UNPAID', createdAt: SPLIT, paymentReport });

    it('tickets being checked can be neither paid nor removed', () => {
        expect(show('/account/tickets', { raffleTickets: [ticket(null)] })).toContain(LINK);
        const page = show('/account/tickets', { raffleTickets: [ticket(OPEN)] });
        expect(page).toContain(SENT);
        expect(page).not.toMatch(/Pay for 1 ticket|Remove 1/);
    });

    it('an unpaid donation has the link, a paid one does not', () => {
        const donation = (status: string) => show('/account/tickets', { donations: [{ id: 'd1', amount: 500, status, createdAt: SPLIT }] });
        expect(donation('PENDING')).toContain(LINK);
        expect(donation('PAID')).not.toContain(LINK);
    });
});
