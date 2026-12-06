/**
 * The 2027 registration flow on a phone, against the local stack and the mock DTB: a new rider,
 * a returning 2026 family, a team whose members join from their invites, and a parent with
 * three children, each to a paid entry. Also the military entry, pay-later link and waitlist.
 * Every step saves to the server draft, so a reload keeps what was entered.
 */
import { devices, type Locator, type Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { approveMilitaryDraft, dtbNext, ensure2027Event, linkFrom, login, sessionToken, setRiderCap, signUp, smsAddress } from './helpers';

const run = Date.now().toString().slice(-7);
const uniq = (n: number) => `${run}${n}`;

type Rider = { firstName: string; lastName: string; idNumber: string; dob: string; gender: 'male' | 'female'; email?: string; phone: string };

/** Fills the full rider form inside `scope` (first and last name only when given). */
async function fillRider(scope: Locator, r: Rider, opts: { names?: boolean; military?: boolean } = {}) {
    if (opts.military) {
        await scope.getByRole('combobox', { name: 'Service', exact: true }).selectOption('KA');
        await scope.getByRole('combobox', { name: 'Rank' }).selectOption('Cpl');
    }
    if (opts.names !== false) {
        await scope.getByLabel('First name').fill(r.firstName);
        await scope.getByLabel('Last name').fill(r.lastName);
    }
    await scope.getByLabel(opts.military ? 'Service number' : 'ID or passport number').fill(r.idNumber);
    await scope.getByLabel('Date of birth').fill(r.dob);
    await scope.getByLabel('Gender').selectOption(r.gender);
    if (r.email) await scope.getByLabel('Email').fill(r.email);
    await scope.getByLabel('Phone number').fill(r.phone);
    await scope.getByLabel('Full cycling kit size').selectOption('M');
    await scope.getByLabel('Emergency contact name').fill('Next of Kin');
    await scope.getByLabel('Emergency contact phone').fill('0711000001');
}

async function chooseCircuit(page: Page, circuit: string, type?: string) {
    await page.getByRole('radio', { name: circuit }).click();
    await page.getByRole('button', { name: 'Continue to Registration' }).click();
    if (type) {
        await page.getByRole('radio', { name: type }).click();
        await page.getByRole('button', { name: 'Continue', exact: true }).click();
    }
}

/** Review → payment page → mock DTB pays → confirmation. */
async function reviewAndPay(page: Page) {
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Review Registration' })).toBeVisible();
    await page.getByRole('button', { name: 'Continue to payment' }).click();
    await expect(page.getByLabel('M-Pesa phone number')).toHaveValue(/^254\d{9}$/);
    await dtbNext('success');
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });
}

test.beforeAll(async ({ request }) => {
    await ensure2027Event(request);
});

test('a new rider logs in with a phone code, registers, retries a failed prompt and pays from the pay-later link', async ({ page, browser }) => {
    const phone = `0712${uniq(0).slice(-6)}`;
    await signUp(page, phone, smsAddress(`254${phone.slice(1)}`), { firstName: 'Wanjiku', lastName: 'Kariuki' }, '/register');
    await expect(page).toHaveURL(/\/register\/circuit$/);
    await chooseCircuit(page, 'BLITZ CIRCUIT', 'Individual Entry');

    await page.getByRole('button', { name: '+ Add the rider' }).click();
    const form = page.getByRole('region', { name: 'Add the rider' });
    await fillRider(form, { firstName: 'Wanjiku', lastName: 'Kariuki', idNumber: uniq(1), dob: '1994-08-15', gender: 'female', email: `wanjiku-${run}@test.local`, phone });
    await form.getByRole('button', { name: 'Add rider' }).click();
    const card = page.getByRole('article', { name: 'Wanjiku Kariuki' });
    await expect(card).toBeVisible();

    // Saved on the server: a reload keeps the rider and the step.
    await page.reload();
    await expect(page).toHaveURL(/\/register\/riders$/);
    await expect(card.getByText(/on ride day/)).toBeVisible();

    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await page.getByRole('button', { name: 'Continue to payment' }).click();
    await dtbNext('fail');
    await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(page.getByText(/cancelled by user/i)).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Retry Send Prompt' })).toBeVisible();

    // Pay later, from another phone: the link opens without logging in.
    await page.getByRole('button', { name: 'Pay later: send me a payment link' }).click();
    const link = await page.getByRole('status').getByRole('link').getAttribute('href');
    expect(link).toMatch(/\/pay\/[\w-]+$/);
    const other = await browser.newContext({ ...devices['Pixel 7'] });
    const payer = await other.newPage();
    await payer.goto(new URL(link!).pathname);
    await expect(payer.getByRole('heading', { name: /Complete Payment/ })).toBeVisible();
    await payer.getByLabel('M-Pesa phone number').fill(phone);
    await dtbNext('success');
    await payer.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(payer.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });
    await expect(payer.getByRole('list', { name: 'Riders' }).getByText(/^\d+$/)).toBeVisible();
    await other.close();
});

test('a returning 2026 family starts from last year and pays', async ({ page }) => {
    await login(page, 'parent@test.local', 'parent@test.local');
    await expect(page).not.toHaveURL(/\/login/);
    await page.goto('/account/entries?year=2026');
    await page.getByRole('link', { name: /Register for 2027/ }).first().click();
    await expect(page).toHaveURL(/\/register\/riders$/);
    await expect(page.getByText(/brought back the riders/)).toBeVisible();
    // Last year's riders, with this year's categories from the server.
    await expect(page.getByRole('article', { name: 'Grace Muthoni' })).toBeVisible();
    await expect(page.getByRole('article', { name: 'Hope Muthoni' }).getByText(/Champs|Cubs/)).toBeVisible();
    await expect(page.getByRole('article', { name: 'Ian Muthoni' })).toBeVisible();

    await page.getByLabel('Relationship to the children').selectOption('parent');
    await page.getByRole('button', { name: 'Save guardian' }).click();
    await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible();
    await reviewAndPay(page);
});

test('a team captain invites members, each joins from their link, and the captain pays', async ({ page, browser }) => {
    test.setTimeout(300_000);
    const captain = { firstName: 'Otieno', lastName: 'Captain', idNumber: uniq(2), dob: '1989-02-02', gender: 'male' as const, email: `captain-${run}@test.local`, phone: `0713${uniq(2).slice(-6)}` };
    await signUp(page, captain.email, captain.email, captain, '/register');
    await chooseCircuit(page, 'CORPORATE CHALLENGE RIDE', 'Team Entry');
    await page.getByRole('textbox', { name: 'Team name' }).fill(`Pedal Pushers ${run}`);
    await page.getByRole('button', { name: 'Save team name' }).click();
    await page.getByRole('button', { name: '+ Add a rider' }).click();
    const form = page.getByRole('region', { name: 'Add a rider' });
    await fillRider(form, captain);
    await form.getByRole('button', { name: 'Add rider' }).click();
    await expect(page.getByRole('article', { name: 'Otieno Captain' })).toBeVisible();

    const members = [
        { firstName: 'Mary', lastName: 'Wambui', email: `mary-${run}@test.local`, idNumber: uniq(3), dob: '1996-06-06', gender: 'female' as const, phone: `0714${uniq(3).slice(-6)}` },
        { firstName: 'John', lastName: 'Kiptoo', email: `john-${run}@test.local`, idNumber: uniq(4), dob: '1991-01-01', gender: 'male' as const, phone: `0715${uniq(4).slice(-6)}` },
    ];
    const since = new Date(Date.now() - 1000);
    await page.getByLabel('Member 1 name').fill('Mary Wambui');
    await page.getByLabel('Member 1 phone or email').fill(members[0].email);
    await page.getByRole('button', { name: '+ Another member' }).click();
    await page.getByLabel('Member 2 name').fill('John Kiptoo');
    await page.getByLabel('Member 2 phone or email').fill(members[1].email);
    await page.getByRole('button', { name: 'Send invites' }).click();
    const invited = page.getByRole('list', { name: 'Invited members' });
    await expect(invited.getByText('Invite sent')).toHaveCount(2);

    // Not ready to pay until everyone has filled in their details.
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(page.getByText(/Waiting for Mary to fill in their details/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue to payment' })).toBeDisabled();

    for (const m of members) {
        const path = await linkFrom(m.email, since, /\/join\/[\w-]+/);
        const ctx = await browser.newContext({ ...devices['Pixel 7'] });
        const p = await ctx.newPage();
        await p.goto(path);
        await expect(p.getByRole('heading', { name: `Join Pedal Pushers ${run}` })).toBeVisible();
        await p.getByRole('link', { name: 'Log in to join' }).click();
        await signUp(p, m.email, m.email, m, path);
        await expect(p).toHaveURL(new RegExp(`${path}$`));
        await fillRider(p.getByRole('region', { name: 'Your details' }), m, { names: false });
        await p.getByRole('button', { name: 'Join the team' }).click();
        await expect(p.getByText(`You're on Pedal Pushers ${run}!`)).toBeVisible();
        await ctx.close();
    }

    await page.goto('/register/riders');
    await expect(invited.getByText('Joined')).toHaveCount(2);
    await reviewAndPay(page);
});

test('a parent registers three children: four fields each, categories from the server', async ({ page }) => {
    const email = `family-${run}@test.local`;
    await signUp(page, email, email, { firstName: 'Akinyi', lastName: 'Odhiambo' }, '/register');
    await chooseCircuit(page, 'FAMILY FUN RIDE');
    await expect(page.getByRole('heading', { name: 'Your Family' })).toBeVisible();
    await page.getByLabel('Relationship to the children').selectOption('parent');
    await page.getByLabel('Your phone number').fill(`0716${uniq(5).slice(-6)}`);
    await page.getByRole('button', { name: 'Save guardian' }).click();
    await expect(page.getByRole('button', { name: 'Saved' })).toBeVisible();

    const children = [['Baraka', '2016-03-01', 'male', 'M'], ['Neema', '2019-07-20', 'female', 'S'], ['Tumaini Odhiambo', '2021-01-10', 'male', 'XS']] as const;
    for (const [name, dob, gender, size] of children) {
        await page.getByRole('button', { name: '+ Add a child' }).click();
        const card = page.getByRole('article', { name: 'New child' });
        await card.getByLabel("Child's name").fill(name);
        await card.getByLabel('Date of birth').fill(dob);
        await card.getByLabel('Gender').selectOption(gender);
        await card.getByLabel('T-shirt size').selectOption(size);
        await card.getByRole('button', { name: 'Add child' }).click();
        const full = name.includes(' ') ? name : `${name} Odhiambo`;
        await expect(page.getByRole('article', { name: full }).getByText(/on ride day/)).toBeVisible();
    }
    await expect(page.getByRole('article', { name: 'Baraka Odhiambo' }).getByText(/Champs|Cubs/)).toBeVisible();
    await reviewAndPay(page);
});

test('a military entry is free once approved and is confirmed without payment', async ({ page, request }) => {
    const email = `military-${run}@test.local`;
    await signUp(page, email, email, { firstName: 'Kiprono', lastName: 'Soldier' }, '/military/register');
    await expect(page).toHaveURL(/\/military\/register\/circuit$/);
    await expect(page.getByRole('radio', { name: 'FAMILY FUN RIDE' })).toHaveCount(0);
    await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
    await page.getByRole('button', { name: '+ Add the rider' }).click();
    const form = page.getByRole('region', { name: 'Add the rider' });
    await fillRider(form, { firstName: 'Kiprono', lastName: 'Soldier', idNumber: uniq(6), dob: '1990-09-09', gender: 'male', email, phone: `0717${uniq(6).slice(-6)}` }, { military: true });
    await form.getByRole('button', { name: 'Add rider' }).click();
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Review Registration' })).toBeVisible();
    // Where the server has the military review, the entry waits until an admin approves it.
    if (await approveMilitaryDraft(request, await sessionToken(page))) {
        await expect(page.getByRole('region', { name: 'Waiting for approval' })).toBeVisible();
        await page.reload();
        await expect(page.getByRole('region', { name: 'Waiting for approval' })).toHaveCount(0);
    }
    await expect(page.getByText('KES 0').last()).toBeVisible();
    await page.getByRole('button', { name: 'Confirm entry' }).click();
    await expect(page.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });
});

test('when the ride is full the rider can join the waitlist instead of paying', async ({ page, request }) => {
    await setRiderCap(request, 1);
    try {
        const email = `waitlist-${run}@test.local`;
        await signUp(page, email, email, { firstName: 'Zawadi', lastName: 'Late' }, '/register');
        await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
        await page.getByRole('button', { name: '+ Add the rider' }).click();
        const form = page.getByRole('region', { name: 'Add the rider' });
        await fillRider(form, { firstName: 'Zawadi', lastName: 'Late', idNumber: uniq(7), dob: '1998-12-12', gender: 'female', email, phone: `0718${uniq(7).slice(-6)}` });
        await form.getByRole('button', { name: 'Add rider' }).click();
        await page.getByRole('button', { name: 'Review', exact: true }).click();
        await expect(page.getByText('The ride is full')).toBeVisible();
        await expect(page.getByRole('button', { name: 'Continue to payment' })).toHaveCount(0);
        await page.getByRole('button', { name: 'Join the waitlist' }).click();
        await expect(page.getByText(/You are number \d+ in the queue/)).toBeVisible();
    } finally {
        await setRiderCap(request, null);
    }
});
