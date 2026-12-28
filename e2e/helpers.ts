import { expect, type APIRequestContext, type Page } from '@playwright/test';

// Settable, so that two stacks can run side by side.
const MAILPIT = process.env.E2E_MAILPIT_URL ?? 'http://localhost:8025/api/v1';
const MOCK_DTB = process.env.E2E_DTB_URL ?? 'http://localhost:4110';
const API = process.env.E2E_API_URL ?? 'http://localhost:4100/api/v1';

type MailSummary = { ID: string; To: { Address: string }[]; Subject: string; Created: string };

/**
 * Waits for the newest message to `address` that arrived after `since`, and returns its text.
 * Queued notifications are sent by the outbox worker once a minute, so allow a little over that.
 */
const MAIL_WAIT_MS = 75_000;

export async function waitForMessage(address: string, since: Date, timeoutMs = MAIL_WAIT_MS): Promise<{ subject: string; text: string }> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${address}"`)}&limit=10`);
        if (res.ok) {
            const { messages } = (await res.json()) as { messages: MailSummary[] };
            const fresh = messages.find(m => new Date(m.Created) >= since);
            if (fresh) {
                const full = (await (await fetch(`${MAILPIT}/message/${fresh.ID}`)).json()) as { Text: string; HTML: string };
                return { subject: fresh.Subject, text: full.Text || full.HTML.replace(/<[^>]+>/g, ' ') };
            }
        }
        await new Promise(r => setTimeout(r, 500));
    }
    throw new Error(`No message for ${address} in Mailpit within ${timeoutMs}ms`);
}

/** SMS are delivered to Mailpit as emails to sms+<2547…>@sms.local. */
export const smsAddress = (phone254: string) => `sms+${phone254}@sms.local`;

export function codeFrom(text: string): string {
    const m = text.match(/\b(\d{6})\b/);
    if (!m) throw new Error(`No 6-digit code in: ${text.slice(0, 200)}`);
    return m[1];
}

/** Logs in through the real UI; the code is read from Mailpit (email or SMS). */
export async function login(page: Page, identifier: string, inbox: string) {
    const since = new Date(Date.now() - 1000);
    await page.goto('/login');
    await page.getByLabel('Email or phone number').fill(identifier);
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('heading', { name: 'Enter your code' })).toBeVisible();
    const { text } = await waitForMessage(inbox, since);
    await page.getByLabel('6-digit code').fill(codeFrom(text));
    await page.getByRole('button', { name: /verify|log in|continue/i }).first().click();
}

/** Sets what the mock DTB does with the next STK push. */
export async function dtbNext(mode: 'success' | 'fail' | 'timeout' | 'duplicate' | 'fail_after_success' | 'reject' | 'wrong_amount' | 'lost_callback', delayMs = 500) {
    const res = await fetch(`${MOCK_DTB}/__control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, once: true, delayMs }),
    });
    expect(res.ok).toBe(true);
}

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

/** The logged-in rider's session token, for API calls made on their behalf. */
export async function sessionToken(page: Page): Promise<string> {
    // Right after the code is typed the login is still being saved.
    await page.waitForFunction(() => localStorage.getItem('rwtwSession'));
    const token = await page.evaluate(() => localStorage.getItem('rwtwSession'));
    expect(token, 'logged in').toBeTruthy();
    return token!;
}

/**
 * Admin creates the 2027 event (prices copied from 2026), so new entries are for 2027.
 * The seed only has 2026, which the account pages show as read-only history.
 * Safe to call more than once.
 */
export async function ensure2027Event(request: APIRequestContext) {
    const login = await request.post(`${API}/admin/auth/login`, { data: { email: 'admin@ridewithwarriors.com', password: 'Password@123' } });
    expect(login.ok()).toBe(true);
    const { token } = await login.json();
    const res = await request.post(`${API}/admin/events`, { headers: bearer(token), data: { year: 2027, name: 'Ride With The Warriors 2027', date: '2027-05-09' } });
    expect([201, 409], await res.text()).toContain(res.status());
}

/**
 * The 2027 event as the January teaser shows it: ride day, place and the registration window
 * from the plan, nothing open yet. Public pages take their year, dates and place from it.
 */
export async function ensureTeaser2027Event(request: APIRequestContext, api = API) {
    const login = await request.post(`${api}/admin/auth/login`, { data: { email: 'admin@ridewithwarriors.com', password: 'Password@123' } });
    expect(login.ok()).toBe(true);
    const headers = bearer((await login.json()).token);
    const created = await request.post(`${api}/admin/events`, { headers, data: { year: 2027, name: 'Ride With The Warriors 2027', date: '2027-05-09' } });
    expect([201, 409], await created.text()).toContain(created.status());
    const res = await request.patch(`${api}/admin/events/2027`, {
        headers,
        data: {
            date: '2027-05-09', location: 'Ulinzi Sports Complex, Langata',
            registrationOpensAt: '2027-02-10T00:00:00+03:00', registrationClosesAt: '2027-04-09T23:59:00+03:00',
            raffleOpensAt: '2027-02-10T00:00:00+03:00', raffleClosesAt: '2027-05-09T00:00:00+03:00',
        },
    });
    expect(res.ok(), await res.text()).toBe(true);
}

export interface RiderDetails {
    firstName: string; lastName: string; email: string; phoneNumber: string; idNumber: string;
    dob: string; gender: 'male' | 'female'; tshirtSize: string;
}

/**
 * An unpaid individual 2027 entry, made through the API the registration screens call.
 * Stands in for those screens (Phase 4) where a test only needs the entry to exist.
 */
export async function register2027(request: APIRequestContext, token: string, circuitId: string, rider: RiderDetails) {
    await ensure2027Event(request);
    const res = await request.post(`${API}/registrations`, {
        headers: bearer(token),
        data: { type: 'individual', circuitId, payload: { riderDetails: { ...rider, emergencyContactName: 'Next of Kin', emergencyPhone: '0711000001' } } },
    });
    expect(res.ok(), await res.text()).toBe(true);
}

/** Edits one of the account's saved riders (My riders), found by name. */
export async function editSavedRider(request: APIRequestContext, token: string, name: { firstName: string; lastName: string }, changes: Record<string, string>) {
    const list = await request.get(`${API}/me/rider-profiles`, { headers: bearer(token) });
    expect(list.ok()).toBe(true);
    const { riders } = (await list.json()) as { riders: { id: string; firstName: string; lastName: string }[] };
    const rider = riders.find(r => r.firstName === name.firstName && r.lastName === name.lastName);
    expect(rider, `${name.firstName} has a saved rider`).toBeTruthy();
    const res = await request.patch(`${API}/me/rider-profiles/${rider!.id}`, { headers: bearer(token), data: changes });
    expect(res.ok(), await res.text()).toBe(true);
}

/**
 * Creates an account through the login page (email or phone) and signs in with the code from
 * Mailpit, then lands on `start`.
 */
export async function signUp(page: Page, identifier: string, inbox: string, name: { firstName: string; lastName: string }, start = '/login') {
    const since = new Date(Date.now() - 1000);
    await page.goto(start === '/login' ? start : `/login?next=${encodeURIComponent(start)}`);
    await page.getByLabel('Email or phone number').fill(identifier);
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('textbox', { name: 'First name' }).fill(name.firstName);
    await page.getByRole('textbox', { name: 'Last name' }).fill(name.lastName);
    await page.getByRole('button', { name: 'Send code' }).click();
    await expect(page.getByRole('heading', { name: 'Enter your code' })).toBeVisible();
    const { text } = await waitForMessage(inbox, since);
    await page.getByLabel('6-digit code').fill(codeFrom(text));
    await page.getByRole('button', { name: /verify|log in|continue/i }).first().click();
}

/** The first link in a message to `address` that matches `path` (e.g. a team invite). */
export async function linkFrom(address: string, since: Date, path: RegExp): Promise<string> {
    const { text } = await waitForMessage(address, since);
    const m = text.match(new RegExp(`https?://[^\\s"<>]*?${path.source}`));
    if (!m) throw new Error(`No ${path} link in: ${text.slice(0, 300)}`);
    return new URL(m[0]).pathname;
}

/** Sets the 2027 rider cap (null: no cap). */
export async function setRiderCap(request: APIRequestContext, riderCap: number | null) {
    const login = await request.post(`${API}/admin/auth/login`, { data: { email: 'admin@ridewithwarriors.com', password: 'Password@123' } });
    const res = await request.patch(`${API}/admin/events/2027`, { headers: bearer((await login.json()).token), data: { riderCap } });
    expect(res.ok(), await res.text()).toBe(true);
}

async function adminHeaders(request: APIRequestContext) {
    const login = await request.post(`${API}/admin/auth/login`, { data: { email: 'admin@ridewithwarriors.com', password: 'Password@123' } });
    expect(login.ok()).toBe(true);
    return bearer((await login.json()).token);
}

/** Riders who hold a 2027 place: paid, confirmed or complimentary (what the rider cap counts). */
export async function paidRiders2027(request: APIRequestContext): Promise<number> {
    const headers = await adminHeaders(request);
    let total = 0;
    for (const status of ['PAID', 'CONFIRMED', 'COMPLEMENTARY']) {
        const res = await request.get(`${API}/admin/registrations?year=2027&status=${status}&limit=1`, { headers });
        expect(res.ok(), await res.text()).toBe(true);
        total += ((await res.json()) as { pagination: { total: number } }).pagination.total;
    }
    return total;
}

/** An admin cancels the entry of rider row `riderId`. */
export async function cancelEntry(request: APIRequestContext, riderId: string) {
    const res = await request.post(`${API}/admin/registrations/${riderId}/cancel`, { headers: await adminHeaders(request), data: { reason: 'Browser test' } });
    expect(res.ok(), await res.text()).toBe(true);
}

/** An admin cancels one rider of a paid team; the entry and the other riders stay. */
export async function cancelRider(request: APIRequestContext, riderId: string) {
    const res = await request.post(`${API}/admin/registrations/${riderId}/cancel-rider`, { headers: await adminHeaders(request), data: { reason: 'Browser test' } });
    expect(res.ok(), await res.text()).toBe(true);
}

/**
 * An unpaid individual 2027 draft with `rider` on it, made through the draft API the registration
 * screens call (PUT /entries/draft, POST /entries/draft/riders). A rider already on it is kept.
 */
export async function draft2027(request: APIRequestContext, token: string, circuitId: string, rider: RiderDetails) {
    await ensure2027Event(request);
    const headers = bearer(token);
    const header = await request.put(`${API}/entries/draft`, { headers, data: { circuitId, type: 'individual' } });
    expect(header.ok(), await header.text()).toBe(true);
    const { draft } = (await header.json()) as { draft: { riders: { firstName: string; lastName: string }[] } };
    if (draft.riders.some(r => r.firstName === rider.firstName && r.lastName === rider.lastName)) return;
    const added = await request.post(`${API}/entries/draft/riders`, {
        headers, data: { rider: { ...rider, emergencyContactName: 'Next of Kin', emergencyPhone: '0711000001' } },
    });
    expect(added.ok(), await added.text()).toBe(true);
}
