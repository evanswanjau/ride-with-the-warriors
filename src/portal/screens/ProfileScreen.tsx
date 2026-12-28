import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuChevronRight } from 'react-icons/lu';
import { useAuth } from '../../context/AuthContext';
import { clearPortalCache } from '../PortalData';
import { useInstallAction } from '../InstallCard';
import { ErrorNote, Sheet, TagButton } from '../../kit';
import { Callout, CodeInput, ScreenHeader, errorMessage } from '../ui';

type Kind = 'email' | 'phone';

/** Shows a 2547… number as 07… */
const localPhone = (p: string | null) => (p ? `0${p.slice(3)}` : null);

/** Email or phone change: code goes to the NEW address, nothing is saved until it's entered. */
function ContactSheet({ kind, onClose, onDone }: { kind: Kind; onClose: () => void; onDone: (msg: string) => void }) {
    const { apiFetch, account, setAccount } = useAuth();
    const current = kind === 'email' ? account?.email : localPhone(account?.phone ?? null);
    const what = kind === 'email' ? 'email address' : 'mobile number';
    const [step, setStep] = useState<1 | 2>(1);
    const [value, setValue] = useState('');
    const [sentTo, setSentTo] = useState('');
    const [devCode, setDevCode] = useState('');
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const start = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setBusy(true);
        setError('');
        const res = await apiFetch('/auth/contact/start', { method: 'POST', body: JSON.stringify({ identifier: value.trim() }) });
        setBusy(false);
        if (!res.ok) {
            setError(await errorMessage(res, 'Could not send the code. Please try again.'));
            return;
        }
        const data = await res.json();
        setSentTo(data.sentTo || value.trim());
        setDevCode(data.devCode || '');
        setCode('');
        setStep(2);
    };

    const verify = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        const res = await apiFetch('/auth/contact/verify', { method: 'POST', body: JSON.stringify({ identifier: value.trim(), code }) });
        setBusy(false);
        if (!res.ok) {
            setError(await errorMessage(res, 'That code is not correct.'));
            return;
        }
        const data = await res.json();
        setAccount(data.account);
        onDone(current ? `Your ${what} has been changed. We've told your old ${what}.` : `Your ${what} has been added.`);
    };

    return (
        <Sheet title={`${current ? 'Change' : 'Add'} ${what}`} onClose={onClose}>
            <div className="rp-progress" aria-hidden><i className="on" /><i className={step === 2 ? 'on' : ''} /></div>
            {step === 1 ? (
                <form className="rp-stack" onSubmit={start}>
                    {current && <p>Current: <strong>{current}</strong></p>}
                    <div className="k-field">
                        <label htmlFor="rp-new-contact">New {what}</label>
                        <input
                            id="rp-new-contact"
                            className="k-input"
                            type={kind === 'email' ? 'email' : 'tel'}
                            inputMode={kind === 'email' ? 'email' : 'tel'}
                            autoComplete={kind === 'email' ? 'email' : 'tel'}
                            placeholder={kind === 'email' ? 'name@example.com' : '0712 345 678'}
                            value={value}
                            onChange={e => setValue(e.target.value)}
                            required
                        />
                    </div>
                    <Callout kind="info">
                        We'll send a 6-digit code to the new {what}. Nothing changes until you enter it.
                        {kind === 'phone' && ' M-Pesa prompts and SMS updates will go to the new number.'}
                    </Callout>
                    <ErrorNote message={error} />
                    <TagButton type="submit" full waiting={busy} disabled={!value.trim()}>{busy ? 'Sending…' : 'Send code'}</TagButton>
                </form>
            ) : (
                <form className="rp-stack" onSubmit={verify}>
                    <p>Enter the 6-digit code we sent to <strong>{sentTo}</strong>. It expires in 10 minutes.</p>
                    {devCode && <p className="rp-sub">Test mode: your code is <strong>{devCode}</strong></p>}
                    <div className="k-field">
                        <label htmlFor="rp-contact-code">6-digit code</label>
                        <CodeInput id="rp-contact-code" value={code} onChange={setCode} />
                    </div>
                    <ErrorNote message={error} />
                    <TagButton type="submit" full waiting={busy} disabled={code.length !== 6}>{busy ? 'Checking…' : 'Verify and save'}</TagButton>
                    <div className="rp-inline rp-inline--between">
                        <button type="button" className="rp-linkbtn" disabled={busy} onClick={() => start()}>Resend code</button>
                        <button type="button" className="rp-linkbtn" onClick={() => { setStep(1); setError(''); }}>Use a different {kind === 'email' ? 'email' : 'number'}</button>
                    </div>
                </form>
            )}
        </Sheet>
    );
}

function NameSheet({ onClose, onDone }: { onClose: () => void; onDone: (msg: string) => void }) {
    const { apiFetch, account, setAccount } = useAuth();
    const [firstName, setFirstName] = useState(account?.firstName ?? '');
    const [lastName, setLastName] = useState(account?.lastName ?? '');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError('');
        const res = await apiFetch('/me/account', { method: 'PATCH', body: JSON.stringify({ firstName: firstName.trim(), lastName: lastName.trim() }) });
        setBusy(false);
        if (!res.ok) {
            setError(await errorMessage(res, 'Could not save. Please try again.'));
            return;
        }
        setAccount((await res.json()).account);
        onDone('Name saved');
    };

    return (
        <Sheet title="Your name" onClose={onClose}>
            <form className="rp-stack" onSubmit={save}>
                <div className="rp-two">
                    <div className="k-field">
                        <label htmlFor="rp-first">First name</label>
                        <input id="rp-first" className="k-input" autoComplete="given-name" value={firstName} onChange={e => setFirstName(e.target.value)} required />
                    </div>
                    <div className="k-field">
                        <label htmlFor="rp-last">Last name</label>
                        <input id="rp-last" className="k-input" autoComplete="family-name" value={lastName} onChange={e => setLastName(e.target.value)} />
                    </div>
                </div>
                <p className="rp-sub">This is the name on your account. Names on entries stay as registered, to match the rider's ID.</p>
                <ErrorNote message={error} />
                <TagButton type="submit" full waiting={busy}>{busy ? 'Saving…' : 'Save'}</TagButton>
            </form>
        </Sheet>
    );
}

const ProfileScreen = () => {
    const { account, signOut } = useAuth();
    const navigate = useNavigate();
    const install = useInstallAction();
    const [sheet, setSheet] = useState<null | 'name' | Kind>(null);
    const [toast, setToast] = useState('');

    if (!account) return null;
    const done = (msg: string) => { setSheet(null); setToast(msg); };

    return (
        <>
            <ScreenHeader title="Profile">
                <p><b>{account.firstName} {account.lastName}</b> · Account since {new Date(account.createdAt).getFullYear()}</p>
            </ScreenHeader>
            <div className="rp-page">
                {toast && <Callout kind="ok">{toast}</Callout>}

                <div className="rp-split">
                    <div className="rp-stack rp-stack--wide">
                        <section className="rp-stack" aria-labelledby="rp-account">
                            <h2 id="rp-account" className="rp-h2">Account</h2>
                            <ul className="rp-list rp-details">
                                <li className="rp-row">
                                    <div className="rp-row-main"><p className="rp-sub">Name</p><p className="rp-row-title">{account.firstName} {account.lastName}</p></div>
                                    <button type="button" className="rp-linkbtn" aria-label="Edit name" onClick={() => setSheet('name')}>Edit</button>
                                </li>
                                <li className="rp-row">
                                    <div className="rp-row-main"><p className="rp-sub">Email</p><p className="rp-row-title">{account.email ?? 'Not added'}</p></div>
                                    <button type="button" className="rp-linkbtn" aria-label={account.email ? 'Change email' : 'Add email'} onClick={() => setSheet('email')}>{account.email ? 'Change' : 'Add'}</button>
                                </li>
                                <li className="rp-row">
                                    <div className="rp-row-main"><p className="rp-sub">Mobile (M-Pesa and SMS)</p><p className="rp-row-title">{localPhone(account.phone) ?? 'Not added'}</p></div>
                                    <button type="button" className="rp-linkbtn" aria-label={account.phone ? 'Change mobile number' : 'Add mobile number'} onClick={() => setSheet('phone')}>{account.phone ? 'Change' : 'Add'}</button>
                                </li>
                            </ul>
                            <p className="rp-sub">You log in with either. A code goes to the new email or number before we save a change.</p>
                        </section>

                        <section className="rp-stack" aria-labelledby="rp-riderdetails">
                            <h2 id="rp-riderdetails" className="rp-h2">Rider details</h2>
                            <Link to="/account/riders" className="rp-list rp-navrow">
                                <span>
                                    <span className="rp-row-title">Date of birth, T-shirt, emergency contact</span>
                                    <span className="rp-sub">Edit them for each rider in My riders</span>
                                </span>
                                <LuChevronRight size={20} aria-hidden />
                            </Link>
                            <Callout kind="info">Your national ID or passport number is locked once registered. Only the organisers can correct it.</Callout>
                        </section>
                    </div>

                    <div className="rp-stack rp-stack--wide">
                        <section className="rp-stack" aria-labelledby="rp-app">
                            <h2 id="rp-app" className="rp-h2">App</h2>
                            <ul className="rp-list rp-details">
                                {!install.installed && (
                                    <li className="rp-row">
                                        <div className="rp-row-main"><p className="rp-row-title">Install on this device</p><p className="rp-sub">Open your bib from the home screen on race day</p></div>
                                        <button type="button" className="rp-linkbtn" onClick={install.start}>Install</button>
                                    </li>
                                )}
                                <li className="rp-row">
                                    <div className="rp-row-main"><p className="rp-row-title">Help and support</p><p className="rp-sub">Questions about entries, payments or your details</p></div>
                                    <Link to="/contact" className="rp-linkbtn">Contact</Link>
                                </li>
                            </ul>
                        </section>
                        <TagButton variant="outline" full onClick={async () => { clearPortalCache(); await signOut(); navigate('/login'); }}>Log out</TagButton>
                    </div>
                </div>
            </div>
            {sheet === 'name' && <NameSheet onClose={() => setSheet(null)} onDone={done} />}
            {(sheet === 'email' || sheet === 'phone') && <ContactSheet kind={sheet} onClose={() => setSheet(null)} onDone={done} />}
            {install.steps}
        </>
    );
};

export default ProfileScreen;
