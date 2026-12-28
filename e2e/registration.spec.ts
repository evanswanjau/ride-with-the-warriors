/**
 * The 2027 registration flow on a phone, against the local stack and the mock DTB: a new rider,
 * a returning 2026 family, a team whose members join from their invites, and a parent with
 * three children, each to a paid entry. Also the pay-later link and the waitlist (military: military.spec.ts).
 * Every step saves to the server draft, so a reload keeps what was entered.
 */
import { devices, type Browser, type Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { dtbNext, ensure2027Event, linkFrom, login, setRiderCap, signUp, smsAddress } from './helpers';
import { chooseCircuit, fillRider, reviewAndPay } from './registerFlow';

const run = Date.now().toString().slice(-7);
const uniq = (n: number) => `${run}${n}`;

test.beforeAll(async ({ request }) => {
    await ensure2027Event(request);
});

test('a new rider logs in with a phone code, registers, retries a failed prompt and pays from the pay-later link', async ({ page, browser }) => {
    const phone = `0712${uniq(0).slice(-6)}`;
    await signUp(page, phone, smsAddress(`254${phone.slice(1)}`), { firstName: 'Wanjiku', lastName: 'Kariuki' }, '/register');
    await expect(page).toHaveURL(/\/register\/circuit$/);
    await chooseCircuit(page, 'BLITZ CIRCUIT', 'Individual Entry');

    const form = page.getByRole('region', { name: 'Your details' });
    // The form is already open, with what the account knows.
    await expect(form.getByLabel('First name')).toHaveValue('Wanjiku');
    await expect(form.getByLabel('Phone number')).toHaveValue(/712\d{6}$/);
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
    await expect(page.getByText(/cancelled on the phone/i)).toBeVisible({ timeout: 20_000 });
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

/** A captain's team of three: two members invited by email, each joined from their own link. */
async function joinedTeam(page: Page, browser: Browser, base: number) {
    const captain = { firstName: 'Otieno', lastName: 'Captain', idNumber: uniq(base + 2), dob: '1989-02-02', gender: 'male' as const, email: `captain-${base}-${run}@test.local`, phone: `0713${uniq(base + 2).slice(-6)}` };
    await signUp(page, captain.email, captain.email, captain, '/register');
    await chooseCircuit(page, 'CORPORATE CHALLENGE RIDE', 'Team Entry');
    await page.getByRole('textbox', { name: 'Team name' }).fill(`Pedal Pushers ${run}${base}`);
    await page.getByRole('button', { name: 'Save team name' }).click();
    await page.getByRole('button', { name: '+ Add your details' }).click();
    const form = page.getByRole('region', { name: 'Add your details' });
    await fillRider(form, captain);
    await form.getByRole('button', { name: 'Add rider' }).click();
    await expect(page.getByRole('article', { name: 'Otieno Captain' })).toBeVisible();

    const members = [
        { firstName: 'Mary', lastName: 'Wambui', email: `mary-${base}-${run}@test.local`, idNumber: uniq(base + 3), dob: '1996-06-06', gender: 'female' as const, phone: `0714${uniq(base + 3).slice(-6)}` },
        { firstName: 'John', lastName: 'Kiptoo', email: `john-${base}-${run}@test.local`, idNumber: uniq(base + 4), dob: '1991-01-01', gender: 'male' as const, phone: `0715${uniq(base + 4).slice(-6)}` },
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
        await expect(p.getByRole('heading', { name: `Join Pedal Pushers ${run}${base}` })).toBeVisible();
        await p.getByRole('link', { name: 'Log in to join' }).click();
        await signUp(p, m.email, m.email, m, path);
        await expect(p).toHaveURL(new RegExp(`${path}$`));
        await fillRider(p.getByRole('region', { name: 'Your details' }), m, { names: false });
        await p.getByRole('button', { name: 'Join the team' }).click();
        await expect(p.getByText(`You're on Pedal Pushers ${run}${base}!`)).toBeVisible();
        await p.reload();
        await expect(p.getByText(`You're on Pedal Pushers ${run}${base}!`)).toBeVisible();
        // Anyone else opening the used link is not told they are on the team.
        const stranger = await browser.newContext({ ...devices['Pixel 7'] });
        const s = await stranger.newPage();
        await s.goto(path);
        await expect(s.getByText('This invite has already been accepted.')).toBeVisible();
        await expect(s.getByText(/You're on/)).toHaveCount(0);
        await expect(s.getByRole('region', { name: 'Invite accepted' }).getByRole('link', { name: 'Log in', exact: true })).toBeVisible();
        await stranger.close();
        await ctx.close();
    }

    await page.goto('/register/riders');
    await expect(invited.getByText('Joined')).toHaveCount(2);
    return { captain, members };
}

test('a team captain invites members, each joins from their link, and the captain pays', async ({ page, browser }) => {
    test.setTimeout(300_000);
    await joinedTeam(page, browser, 0);
    await reviewAndPay(page);
});

test('a team pays rider by rider: each from their own link, and the captain for anyone left', async ({ page, browser }) => {
    test.setTimeout(400_000);
    const { members: [mary] } = await joinedTeam(page, browser, 90);
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(page.getByRole('radio', { name: 'I pay for everyone' })).toBeChecked();
    await page.getByRole('radio', { name: 'Each rider pays for themselves' }).click();
    const send = page.getByRole('button', { name: 'Send payment links' });
    await expect(send).toBeEnabled();
    // The choice is saved on the entry, and the account sends the captain back here, not to pay for all.
    await page.reload();
    await expect(page.getByRole('radio', { name: 'Each rider pays for themselves' })).toBeChecked();
    await page.goto('/account');
    await page.getByRole('link', { name: 'Send payment links' }).first().click();
    const since = new Date(Date.now() - 1000);
    await send.click();
    await expect(page).toHaveURL(/\/account\/entries\//);
    await expect(page.getByText('0 of 3 riders paid')).toBeVisible();
    const entryUrl = page.url();

    // Mary pays her own share from her own link, and sees her own confirmation.
    const payPath = await linkFrom(mary.email, since, /\/pay\/[\w-]+/);
    const ctx = await browser.newContext({ ...devices['Pixel 7'] });
    const p = await ctx.newPage();
    await p.goto(payPath);
    await expect(p.getByRole('heading', { name: 'Pay Your Share!' })).toBeVisible();
    await p.getByLabel('M-Pesa phone number').fill('254714000001');
    await dtbNext('success');
    await p.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
    await expect(p.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });
    const riders = p.getByRole('list', { name: 'Riders' });
    await expect(riders.getByRole('listitem')).toHaveCount(1);
    await expect(riders).toContainText('Mary');
    await expect(riders).not.toContainText('—');
    await ctx.close();

    // The captain sees who has paid, reminds one and pays for one.
    await page.goto(entryUrl);
    await expect(page.getByText('1 of 3 riders paid')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Pay for Mary Wambui' })).toHaveCount(0);
    // The server sends the same link at most once a minute.
    await page.waitForTimeout(Math.max(0, since.getTime() + 65_000 - Date.now()));
    await page.getByRole('button', { name: 'Send the link to John Kiptoo again' }).click();
    await expect(page.getByText('Link sent to John.')).toBeVisible();
    for (const name of ['John Kiptoo', 'Otieno Captain']) {
        await page.goto(entryUrl);
        await page.getByRole('link', { name: `Pay for ${name}` }).click();
        await expect(page.getByText(`${name}'s share`)).toBeVisible();
        // A team paying rider by rider has no whole-team pay link.
        await expect(page.getByRole('button', { name: /Pay later/ })).toHaveCount(0);
        await dtbNext('success');
        await page.getByRole('button', { name: 'Send M-Pesa Prompt' }).click();
        await expect(page.getByRole('heading', { name: /You're In!/ })).toBeVisible({ timeout: 30_000 });
    }
    await page.goto(entryUrl);
    await expect(page.getByText('3 of 3 riders paid')).toBeVisible();
    await expect(page.locator('.rp-bib-no')).toHaveCount(3);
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

test('when the ride is full the rider can join the waitlist instead of paying', async ({ page, request }) => {
    await setRiderCap(request, 1);
    try {
        const email = `waitlist-${run}@test.local`;
        await signUp(page, email, email, { firstName: 'Zawadi', lastName: 'Late' }, '/register');
        await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
        const form = page.getByRole('region', { name: 'Your details' });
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

test('a failed swap of the one rider keeps them on the entry, and the screen shows what the server has', async ({ page }) => {
    const email = `swap-${run}@test.local`;
    await signUp(page, email, email, { firstName: 'Otieno', lastName: 'Swap' }, '/register');
    await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
    // Two saved riders: Halima (added, then taken off) and Juma (on the entry).
    for (const [first, n] of [['Halima', 8], ['Juma', 9]] as const) {
        // The first form is the account holder's own; "someone new" opens an empty one.
        const form = page.getByRole('region', { name: first === 'Halima' ? 'Your details' : 'Add the rider' });
        await fillRider(form, { firstName: first, lastName: 'Swap', idNumber: uniq(n), dob: '1990-01-01', gender: 'female', phone: `0713${uniq(n).slice(-6)}` });
        await form.getByRole('button', { name: 'Add rider' }).click();
        await expect(page.getByRole('article', { name: `${first} Swap` })).toBeVisible();
        if (first === 'Halima') {
            await page.getByRole('button', { name: 'Register someone new instead' }).click();
            await expect(page.getByRole('article', { name: 'Halima Swap' })).toHaveCount(0);
        }
    }
    await page.reload();
    const halima = page.getByRole('radio', { name: 'Halima Swap' });
    await expect(page.getByRole('radio', { name: 'Juma Swap' })).toBeChecked();

    // The new rider can't be added: Juma stays on the entry.
    await page.route('**/entries/draft/riders', route => route.fulfill({ status: 500, json: { error: { code: 'INTERNAL', message: 'Something broke' } } }));
    await halima.click();
    await expect(page.getByText('Something broke')).toBeVisible();
    await page.unrouteAll();
    await page.reload();
    await expect(page.getByRole('radio', { name: 'Juma Swap' })).toBeChecked();

    // Halima is added but Juma can't be taken off: the screens show the entry as the server has it.
    await page.route('**/entries/draft/riders/*', route => (route.request().method() === 'DELETE'
        ? route.fulfill({ status: 500, json: { error: { code: 'INTERNAL', message: 'Something broke' } } }) : route.continue()));
    await halima.click();
    await expect(page.getByText('Something broke')).toBeVisible();
    await page.unrouteAll();
    await page.getByRole('button', { name: 'Review', exact: true }).click();
    await expect(page.getByText('An individual entry has one rider.')).toBeVisible();
});

test('a rider can enter a passport number; a number that is neither an ID nor a passport is explained', async ({ page }) => {
    const email = `passport-${run}@test.local`;
    await signUp(page, email, email, { firstName: 'Ingrid', lastName: 'Visitor' }, '/register');
    await chooseCircuit(page, 'RECON CIRCUIT', 'Individual Entry');
    const form = page.getByRole('region', { name: 'Your details' });
    await fillRider(form, { firstName: 'Ingrid', lastName: 'Visitor', idNumber: 'AB-1', dob: '1985-05-05', gender: 'female', email, phone: `0714${uniq(6).slice(-6)}` });
    await form.getByRole('button', { name: 'Add rider' }).click();
    await expect(form.getByText(/national ID number \(4 to 10 digits\) or a passport number \(6 to 12 letters and digits\)/)).toBeVisible();

    await form.getByLabel('National ID or passport number').fill(`pa${uniq(6)}`.slice(0, 12));
    await form.getByRole('button', { name: 'Add rider' }).click();
    await expect(page.getByRole('article', { name: 'Ingrid Visitor' })).toBeVisible();
});
