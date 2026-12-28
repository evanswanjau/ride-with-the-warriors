/**
 * What a rider can do about an unpaid place or ticket, and what the site shows once an organiser
 * cancels one rider: leaving a team, giving up a team, removing unpaid raffle tickets, and
 * payments that M-Pesa is slow to answer or the organisers have to check.
 */
import type { APIRequestContext, Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { cancelEntry, cancelRider, dtbNext, ensure2027Event, linkFrom, sessionToken, signUp } from './helpers';

const API = process.env.E2E_API_URL ?? 'http://localhost:4100/api/v1';
const run = Date.now().toString().slice(-7);

async function call<T>(request: APIRequestContext, page: Page, method: 'GET' | 'POST' | 'PUT', path: string, data?: unknown): Promise<T> {
    const res = await request.fetch(`${API}${path}`, { method, headers: { Authorization: `Bearer ${await sessionToken(page)}` }, data });
    expect(res.ok(), `${method} ${path}: ${await res.text()}`).toBe(true);
    return await res.json() as T;
}

const details = (firstName: string, n: number) => ({
    firstName, lastName: 'Teamster', idNumber: `${run}${n}`, dob: '1990-03-03', gender: n % 2 ? 'female' : 'male', email: `${firstName.toLowerCase()}-${run}@test.local`,
    phoneNumber: `0712${run.slice(-5)}${n}`, tshirtSize: 'M', emergencyContactName: 'Next of Kin', emergencyPhone: '0711000001',
});

test.beforeAll(async ({ request }) => {
    await ensure2027Event(request);
});

test('a member leaves an unpaid team; the captain can give it up only until someone has paid; a cancelled rider has no bib', async ({ page, browser, request }) => {
    test.setTimeout(300_000);
    const team = `Leavers ${run}`;
    const [captain, second, third, member] = [details('Atieno', 1), details('Barasa', 2), details('Chelimo', 3), details('Doreen', 5)];
    await signUp(page, captain.email, captain.email, captain, '/account');
    await call(request, page, 'PUT', '/entries/draft', { circuitId: 'corporate', type: 'team', teamName: team });
    for (const rider of [captain, second, third]) await call(request, page, 'POST', '/entries/draft/riders', { rider });
    const since = new Date(Date.now() - 1000);
    const { draft } = await call<{ draft: { id: string } }>(request, page, 'POST', '/entries/draft/invites', { members: [{ firstName: 'Doreen', email: member.email }], send: true });

    // Doreen joins, then changes her mind.
    const path = await linkFrom(member.email, since, /\/join\/[\w-]+/);
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    await signUp(p, member.email, member.email, member, '/account');
    await call(request, p, 'POST', `/invites/${path.split('/').pop()}/accept`, member);
    await p.goto('/account/entries');
    await p.getByRole('article', { name: team }).getByRole('link', { name: 'Details' }).click();
    // Nothing is paid yet, so the payment note does not say it is.
    await expect(p.getByText('The person who registered you has not paid yet. You get your bib after payment.')).toBeVisible();
    await expect(p.getByText(/Paid by the person/)).toHaveCount(0);
    await p.getByRole('button', { name: 'Leave team' }).click();
    const ask = p.getByRole('dialog', { name: 'Leave this team?' });
    await ask.getByRole('button', { name: 'Stay on the team' }).click();
    await expect(ask).toHaveCount(0);
    await p.getByRole('button', { name: 'Leave team' }).click();
    await ask.getByRole('button', { name: 'Leave team' }).click();
    await expect(p).toHaveURL(/\/account\/entries$/);
    await expect(p.getByRole('article', { name: team })).toHaveCount(0);
    await ctx.close();

    // The captain's own open draft is changed in the registration steps, not given up here.
    await page.goto('/account/entries');
    await page.getByRole('article', { name: team }).getByRole('link', { name: 'Details' }).click();
    await expect(page.getByRole('heading', { name: 'Payment' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Give up this team' })).toHaveCount(0);

    await call(request, page, 'PUT', '/entries/draft', { circuitId: 'corporate', type: 'team', teamName: team, payMode: 'EACH' });
    const { riders } = await call<{ riders: { riderId: string; firstName: string }[] }>(request, page, 'POST', `/entries/${draft.id}/share-links`, {});
    expect(riders.map(r => r.firstName).sort()).toEqual(['Atieno', 'Barasa', 'Chelimo']);
    await page.reload();
    await page.getByRole('button', { name: 'Give up this team' }).click();
    await page.getByRole('button', { name: 'Keep the team' }).click();

    for (const { riderId } of riders) {
        await dtbNext('success');
        await call(request, page, 'POST', '/registrations/pay/stk-push', { registrationId: riderId, phoneNumber: '254712000001' });
        await expect.poll(async () => (await call<{ registration: { status: string } }>(request, page, 'GET', `/registrations/${riderId}`)).registration.status).toBe('PAID');
    }
    await page.reload();
    await expect(page.locator('.rp-bib-no')).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Give up this team' })).toHaveCount(0);

    // An organiser cancels one rider: the entry stays paid, that rider has nothing to show.
    await cancelRider(request, riders.find(r => r.firstName === 'Barasa')!.riderId);
    await page.reload();
    await expect(page.locator('.rp-bib-no')).toHaveCount(2);
    await expect(page.getByRole('img', { name: 'Check-in QR code for Barasa Teamster' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Hire a bike' })).toHaveCount(2);
    await expect(page.locator('.rp-bib--pending')).toContainText(/Cancelled.*Barasa Teamster/i);
    await page.goto('/account/entries');
    const card = page.getByRole('article', { name: team });
    await expect(card).toContainText('2 riders');
    await expect(card.getByRole('listitem').filter({ hasText: 'Barasa' })).toContainText('Cancelled');
});

test('unpaid raffle tickets can be removed, and buying again says so', async ({ page, request }) => {
    const buyer = details('Edith', 6);
    await signUp(page, buyer.email, buyer.email, buyer, '/account');
    await call(request, page, 'POST', '/raffle', { ...buyer, quantity: 3 });
    await page.goto('/account/tickets');
    await page.getByRole('button', { name: 'Remove 3 unpaid tickets' }).click();
    const ask = page.getByRole('dialog', { name: 'Remove tickets?' });
    await ask.getByRole('button', { name: 'Keep them' }).click();
    await expect(page.getByText('Number after payment')).toHaveCount(3);

    await page.getByRole('button', { name: 'Remove 3 unpaid tickets' }).click();
    await ask.getByRole('button', { name: 'Remove tickets' }).click();
    await expect(page.getByText('3 unpaid tickets removed.')).toBeVisible();
    await expect(page.getByText('Number after payment')).toHaveCount(0);

    // While a payment is out, the server keeps them and says why.
    const { ticketIds } = await call<{ ticketIds: string[] }>(request, page, 'POST', '/raffle', { ...buyer, quantity: 1 });
    await dtbNext('timeout');
    await call(request, page, 'POST', '/raffle/pay/stk-push', { ticketIds, phoneNumber: '254712000001' });
    await page.reload();
    await page.getByRole('button', { name: 'Remove 1 unpaid ticket' }).click();
    await ask.getByRole('button', { name: 'Remove ticket' }).click();
    await expect(ask.getByText(/A payment for these tickets is being checked/)).toBeVisible();
});

test('raffle: a prompt that is out is waited for, and money being checked is never called a failure', async ({ page, request }) => {
    const buyer = details('Faith', 7);
    await signUp(page, buyer.email, buyer.email, buyer, '/account');
    const { ticketIds } = await call<{ ticketIds: string[] }>(request, page, 'POST', '/raffle', { ...buyer, quantity: 2 });
    await page.goto(`/raffle/payment/bulk?ids=${ticketIds.join(',')}`);
    await page.getByLabel('M-Pesa phone number').fill('254712000001');

    // M-Pesa takes less than the price: the server keeps the money for an organiser to look at.
    await dtbNext('wrong_amount');
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByText('Prompt Sent!')).toBeVisible();
    await page.waitForTimeout(3000);
    await page.getByRole('button', { name: "Didn't receive the prompt? Send again" }).click();
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByRole('heading', { name: 'Do not pay again' })).toBeVisible();
    await expect(page.getByRole('button', { name: /prompt/i })).toHaveCount(0);
    await expect(page.getByText(/not confirmed|failed/i)).toHaveCount(0);
});

test('donation: a second prompt waits for the first, a refusal says why, and a payment is thanked for', async ({ page }) => {
    await page.goto('/donate?amount=500');
    await page.getByLabel('Full name').fill('Gift Giver');
    await page.getByLabel('Email address').fill(`gift-${run}@test.local`);
    await page.getByLabel('M-Pesa phone number').fill('0712000001');
    await dtbNext('fail');
    await page.getByRole('button', { name: 'Donate KES 500' }).click();
    await expect(page.getByText('The payment was cancelled on the phone. Try again when you are ready.')).toBeVisible({ timeout: 20_000 });

    await dtbNext('success', 6000);
    await page.getByRole('button', { name: 'Donate KES 500' }).click();
    await page.getByRole('button', { name: "Didn't receive the prompt? Send again" }).click();
    await page.getByRole('button', { name: 'Donate KES 500' }).click();
    await expect(page.getByText('A payment prompt is already on your phone')).toBeVisible();
    await expect(page.getByRole('button', { name: /Send a new prompt in \d+s/ })).toBeDisabled();
    await expect(page.getByRole('heading', { name: /Thank you/i })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('KES 500')).toBeVisible();
});

test('a bike hired after paying is paid from the entry page', async ({ page, request }) => {
    const rider = details('Hassan', 8);
    await signUp(page, rider.email, rider.email, rider, '/account');
    await call(request, page, 'PUT', '/entries/draft', { circuitId: 'recon', type: 'individual' });
    const { riderId } = await call<{ riderId: string }>(request, page, 'POST', '/entries/draft/riders', { rider });
    await dtbNext('success');
    await call(request, page, 'POST', '/registrations/pay/stk-push', { registrationId: riderId, phoneNumber: '254712000001' });
    await expect.poll(async () => (await call<{ registration: { status: string } }>(request, page, 'GET', `/registrations/${riderId}`)).registration.status).toBe('PAID');
    await page.goto('/account/entries');
    await page.getByRole('link', { name: 'Details' }).first().click();
    await page.getByRole('button', { name: 'Hire a bike' }).click();
    await page.getByLabel('M-Pesa number').fill('0712000001');
    await dtbNext('success', 3000);
    await page.getByRole('button', { name: /^Pay KES/ }).click();
    await expect(page.getByText('Prompt Sent!')).toBeVisible();
    await expect(page.getByText(/Bike hired/)).toBeVisible({ timeout: 20_000 });
});

test('a past entry offers the next ride until there is a live entry for it: a cancelled one or a raffle ticket does not count', async ({ page, request }) => {
    // Paid for 2026 without an account (server/prisma/seed-demo.ts): the entry is claimed on the first login.
    const rider = { ...details('Wanjiku', 9), lastName: 'Kariuki', email: 'crowd100@test.local' };
    await signUp(page, rider.email, rider.email, rider, '/account');
    const again = page.getByRole('link', { name: 'Register for 2027' });
    await expect(page.getByRole('heading', { name: 'My entries · 2026' })).toBeVisible();
    await expect(again).toBeVisible();
    /** The 2026 list, then the entry's own page. */
    const offered = async (count: number) => {
        const known = page.waitForResponse(res => res.url().includes('/me/history?year=2027'));
        await page.goto('/account/entries?year=2026');
        await known;
        await expect(page.getByRole('article', { name: 'Recon circuit' })).toBeVisible();
        await expect(again).toHaveCount(count);
        await page.getByRole('link', { name: 'Details' }).click();
        await expect(page.getByText('RWTW 2026 is over.')).toBeVisible();
        await expect(again).toHaveCount(count);
    };

    await call(request, page, 'POST', '/raffle', { ...rider, quantity: 1 });
    await offered(1);
    await call(request, page, 'PUT', '/entries/draft', { circuitId: 'recon', type: 'individual' });
    const { riderId } = await call<{ riderId: string }>(request, page, 'POST', '/entries/draft/riders', { rider });
    await offered(0);
    await dtbNext('success');
    await call(request, page, 'POST', '/registrations/pay/stk-push', { registrationId: riderId, phoneNumber: '254712000001' });
    await expect.poll(async () => (await call<{ registration: { status: string } }>(request, page, 'GET', `/registrations/${riderId}`)).registration.status).toBe('PAID');
    await cancelEntry(request, riderId);
    await offered(1);
});
