import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import { useMyDetails } from '../auth/useMyDetails';
import { useAuth } from '../context/AuthContext';
import { PAGES27 } from '../data/highlights';
import { Card, Em, ErrorNote, Eyebrow, OptionCard, Section, TagButton, TagLink, TextField, TextLink } from '../kit';
import { mpesaPhone, mpesaPhoneProblem } from '../register/fields';
import { createDonationPayment } from '../register/pay/itemPayments';
import { isOut } from '../register/pay/promptMachine';
import { PaymentReport } from '../register/pay/PaymentReport';
import { PromptNote, PromptWait } from '../register/pay/PromptWait';
import { usePrompt } from '../register/pay/usePrompt';
import PageHero from './page27/PageHero';
import './forms27.css';

/** "5000" as "5,000"; anything that is not a number yet as ''. */
const money = (v: string) => (v && !isNaN(Number(v)) ? Number(v).toLocaleString('en-US') : '');

/** The server refuses less (KES). */
const MIN_DONATION = 10;

/** Keeps the faces in view and the bib, which carries a past year, out. */
const FACES = '50% 12%';

const DonatePage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const presetAmounts = ['100', '500', '1000', '5000'];
    const [amount, setAmount] = useState<string>(searchParams.get('amount') || '100');
    const [customAmount, setCustomAmount] = useState<string>('');
    const [amountChecked, setAmountChecked] = useState(false);
    const amountInput = useRef<HTMLInputElement>(null);
    const [isCustom, setIsCustom] = useState(searchParams.get('amount') ? !presetAmounts.includes(searchParams.get('amount')!) : false);


    // Donor Info: a logged-in donor's own details, until they type others (null: nothing typed)
    const { account, loading: accountLoading } = useAuth();
    const me = useMyDetails();
    const [typedName, setName] = useState<string | null>(null);
    const [typedEmail, setEmail] = useState<string | null>(null);
    const [typedPhone, setPhone] = useState<string | null>(null);
    const [editing, setEditing] = useState(false);
    const name = typedName ?? (me ? `${me.firstName} ${me.lastName}`.trim() : '');
    const email = typedEmail ?? me?.email ?? '';
    const phone = typedPhone ?? me?.phoneNumber ?? '';
    // Shown in place of the boxes when the account has both.
    const known = !editing && typedName === null && typedEmail === null && !!name && !!me?.email;
    const [phoneError, setPhoneError] = useState('');
    const phoneNote = phoneError || (typedPhone === null && phone ? mpesaPhoneProblem(phone) : '');

    // Payment
    const [error, setError] = useState<string | null>(null);
    const [paid, setPaid] = useState(false);
    const [donation] = useState(createDonationPayment);
    const finalAmount = isCustom ? customAmount : amount;
    const prompt = usePrompt({
        send: to => donation.send({ amount: finalAmount, name: name.trim(), email: email.trim() }, to),
        check: donation.check,
        onPaid: () => setPaid(true),
    });
    const out = isOut(prompt.status);
    const refused = prompt.status === 'failed' || prompt.status === 'unclear';

    // The waiting, failed and paid views are shorter than the form: bring them into view.
    const card = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (paid) window.scrollTo({ top: 0, behavior: 'instant' });
        else if (out || refused) card.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }, [paid, out, refused]);

    useEffect(() => { if (phoneError) card.current?.querySelector<HTMLElement>('input[type="tel"]')?.focus(); }, [phoneError]);

    useEffect(() => {
        const urlAmount = searchParams.get('amount');
        if (urlAmount) {
            if (presetAmounts.includes(urlAmount) && !isCustom) {
                // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is outside React: Back and links change the amount
                setAmount(urlAmount);
                setIsCustom(false);
                setCustomAmount('');
            } else {
                setAmount('custom');
                setCustomAmount(urlAmount);
                setIsCustom(true);
            }
        } else if (!isCustom) {
            // Default to 100 if no amount in URL, unless the donor is typing their own
            setAmount('100');
            setIsCustom(false);
            setCustomAmount('');
        }
    }, [searchParams]); // Note: isCustom is not in deps to prevent loop, but searchParams change will trigger it


    const handleAmountSelect = (val: string) => {
        if (val === 'custom') {
            setIsCustom(true);
            setAmount('custom');
            if (customAmount) setSearchParams({ amount: customAmount });
            else {
                const params = new URLSearchParams(searchParams);
                params.delete('amount');
                setSearchParams(params);
            }
        } else {
            setIsCustom(false);
            setAmount(val);
            setSearchParams({ amount: val });
        }
    };

    const handleCustomChange = (val: string) => {
        // Prevent negative or zero amounts immediately if they are numbers
        if (val && !isNaN(Number(val)) && Number(val) < 1) {
            setCustomAmount('1');
            setSearchParams({ amount: '1' });
            return;
        }
        setCustomAmount(val);
        if (val) setSearchParams({ amount: val });

        else {
            const params = new URLSearchParams(searchParams);
            params.delete('amount');
            setSearchParams(params);
        }
    };

    const handleDonate = () => {
        prompt.edit();
        setError(null);
        if (!(Number(finalAmount) >= MIN_DONATION)) {
            // Only a typed amount can be too low; the message is beside its field.
            setAmountChecked(true);
            amountInput.current?.focus();
            return;
        }
        if (!name.trim()) {
            setError('Please enter your full name.');
            return;
        }
        if (!email.trim() || !email.includes('@')) {
            setError('Please enter a valid email address.');
            return;
        }
        const phoneProblem = mpesaPhoneProblem(phone);
        setPhoneError(phoneProblem);
        if (!phoneProblem) void prompt.start(mpesaPhone(phone));
    };

    const given = money(finalAmount);
    const donationId = donation.id();
    const amountTooLow = amountChecked && !(Number(customAmount) >= MIN_DONATION);

    if (paid) {
        return (
            <Layout isFullWidth>
                <PageHero
                    photo={PAGES27.medal} position="50% 25%"
                    eyebrow="Donation received"
                    title={<>Thank <Em>you!</Em></>}
                    lead="Your gift supports soldiers' mental health."
                    aside={(
                        <Card edge>
                            <Eyebrow>We received</Eyebrow>
                            <p className="f27-given">KES {money(String(donation.paidAmount()))}</p>
                            <TagLink to="/" full>Return home</TagLink>
                        </Card>
                    )}
                />
            </Layout>
        );
    }

    return (
        <Layout isFullWidth>
            <PageHero
                photo={PAGES27.give} position={FACES}
                eyebrow="Donate"
                title={<>Give to <br />the <Em>ride</Em></>}
                lead="Your gift supports soldiers' mental health."
                tape={['Pay by M-Pesa', 'No account needed']}
            />

            <div className="k-root">
                <Section className="f27" label="Donate">
                    <div ref={card} className="f27-in">
                        <Card edge className="f27-form">
                            <PaymentReport prompt={prompt} item={donation.item()} phone={phone}>
                                {out ? (
                                    <>
                                        <PromptWait prompt={prompt} onSend={handleDonate} />
                                        <p className="f27-id">KES {given} · Donation ID: {donationId}</p>
                                    </>
                                ) : (
                                    <>
                                        <PromptNote prompt={prompt} />
                                        {refused && donationId && <p className="f27-id">Donation ID: {donationId}</p>}

                                        <fieldset>
                                            <legend>Amount in KES</legend>
                                            <div className="f27-amounts">
                                                {presetAmounts.map((amt) => (
                                                    <OptionCard key={amt} name="amount" value={amt} checked={!isCustom && amount === amt} onChange={handleAmountSelect} title={money(amt)} />
                                                ))}
                                                <OptionCard name="amount" value="custom" checked={isCustom} onChange={handleAmountSelect} title="Other amount" />
                                            </div>
                                            {isCustom && (
                                                <div className={`k-field f27-custom ${amountTooLow ? 'k-field--err' : ''}`}>
                                                    <label htmlFor="custom-amount">Your amount</label>
                                                    <span>
                                                        <span aria-hidden="true">KES</span>
                                                        <input
                                                            ref={amountInput} id="custom-amount" className="k-input" type="number" min={MIN_DONATION} inputMode="numeric"
                                                            aria-invalid={amountTooLow || undefined} aria-describedby="custom-amount-note"
                                                            value={customAmount} onChange={(e) => handleCustomChange(e.target.value)} placeholder="Enter amount..."
                                                        />
                                                    </span>
                                                    <small id="custom-amount-note" role={amountTooLow ? 'alert' : undefined}>{amountTooLow ? `Enter KES ${MIN_DONATION} or more.` : `Minimum KES ${MIN_DONATION}.`}</small>
                                                </div>
                                            )}
                                        </fieldset>

                                        <fieldset>
                                            <legend>Your details</legend>
                                            {known ? (
                                                <div className="f27-known">
                                                    <p><strong>{name}</strong><br />{email}</p>
                                                    <button type="button" className="f27-link" aria-label="Change your details" onClick={() => setEditing(true)}>Change</button>
                                                </div>
                                            ) : (
                                                <>
                                                    {!account && !accountLoading && (
                                                        <p><TextLink to={`/login?next=${encodeURIComponent(`/donate?${searchParams}`)}`}>Log in</TextLink> to fill these in, or type them below.</p>
                                                    )}
                                                    <div className="f27-grid">
                                                        <TextField label="Full name" value={name} onChange={setName} placeholder="John Doe" autoComplete="name" />
                                                        <TextField label="Email address" type="email" value={email} onChange={setEmail} placeholder="john@example.com" autoComplete="email" />
                                                    </div>
                                                </>
                                            )}
                                            <TextField label="M-Pesa phone number" type="tel" inputMode="tel" value={phone} onChange={v => { setPhone(v); setPhoneError(''); }} error={phoneNote} placeholder="07XX XXX XXX" autoComplete="tel" helper="We'll send the M-Pesa prompt here." />
                                        </fieldset>

                                        <ErrorNote message={error ?? ''} />

                                        <TagButton full waiting={prompt.status === 'sending'} onClick={handleDonate}>
                                            {prompt.status === 'sending' ? 'Sending prompt…' : given ? `Donate KES ${given}` : 'Donate'}
                                        </TagButton>
                                    </>
                                )}
                            </PaymentReport>
                        </Card>
                    </div>
                </Section>
            </div>
        </Layout>
    );
};

export default DonatePage;
