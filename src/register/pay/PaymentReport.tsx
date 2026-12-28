/**
 * "I paid, but got no confirmation": the rider sends the code, the amount and the phone of a
 * payment we never heard of, and the organisers check it. It goes around whatever the page shows
 * for a prompt (usePrompt.ts). While a report is open nobody is asked to pay again; one that was
 * turned down shows its reason and lets the rider send another.
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Eyebrow, Headline, TagButton, TextField } from '../../kit';
import { PublicApiError, publicApi, type ReportItem, type RiderReport } from '../../publicApi';
import { cleanCode, parseKes } from '../../utils/moneyInput';
import { ErrorNote, LinkButton } from '../ui';
import type { Prompt } from './usePrompt';
import { REPORT_LINK, SENT_NEXT, SENT_TITLE, mayReport, reportMistakes } from './reportRules';

export function ReportSent({ compact = false }: { compact?: boolean }) {
    if (compact) return <p role="status"><strong>{SENT_TITLE}</strong> {SENT_NEXT}</p>;
    return (
        <div className="f27-wait" role="status">
            <Eyebrow>Checking your payment</Eyebrow>
            <Headline size="card">{SENT_TITLE}</Headline>
            <p>{SENT_NEXT}</p>
        </div>
    );
}

/** The organisers could not find the payment: their own words. */
export const ReportRejected = ({ report }: { report: RiderReport }) => (
    <div className="r27-held" role="alert">
        <strong>We could not confirm your payment</strong>
        <p>{report.reason}</p>
    </div>
);

export function ReportForm({ item, phone: known, onSent, onPaid, onBack }: {
    item: ReportItem;
    /** The number the prompt went to, when known. */
    phone?: string | null;
    onSent: (report: RiderReport) => void;
    /** The server says it is paid after all. */
    onPaid: () => void;
    onBack: () => void;
}) {
    const [code, setCode] = useState('');
    const [amount, setAmount] = useState('');
    const [phone, setPhone] = useState(known ?? '');
    const [note, setNote] = useState('');
    const [tried, setTried] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const form = useRef<HTMLFormElement>(null);
    const mistakes = reportMistakes({ code, amount, phone });
    const shown = tried ? mistakes : {};

    // The link that opened the form is gone: keyboard and screen reader go on from here.
    useEffect(() => { form.current?.querySelector('input')?.focus(); }, []);

    const send = async (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        setError('');
        const amountKes = parseKes(amount);
        if (!amountKes || Object.keys(mistakes).length > 0) {
            // After the errors are drawn.
            setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
            return;
        }
        setBusy(true);
        try {
            const { report } = await publicApi.reportPayment(item, { mpesaCode: cleanCode(code), amountKes, phone: phone.trim(), ...(note.trim() ? { note: note.trim() } : {}) });
            onSent(report);
        } catch (err) {
            const refused = err instanceof PublicApiError ? err.code : '';
            // Sent already, from another tab or by someone else.
            if (refused === 'REPORT_OPEN') { onSent({ status: 'OPEN', reason: null, createdAt: new Date().toISOString() }); return; }
            if (refused === 'ALREADY_PAID') onPaid();
            setError(err instanceof Error ? err.message : 'Your details could not be sent. Try again.');
            setBusy(false);
        }
    };

    return (
        <form ref={form} className="r27-report" onSubmit={e => void send(e)} noValidate>
            <p>Copy the details from your M-Pesa message. We will check them.</p>
            <TextField label="M-Pesa code" value={code} onChange={setCode} autoComplete="off" placeholder="TLS4ABC123" required error={shown.code} />
            <TextField label="Amount paid, KES" value={amount} onChange={setAmount} inputMode="numeric" autoComplete="off" required error={shown.amount} />
            <TextField label="Phone that paid" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={setPhone} required error={shown.phone} />
            <TextField label="Note (optional)" value={note} onChange={v => setNote(v.slice(0, 500))} />
            <ErrorNote message={error} />
            <TagButton type="submit" full waiting={busy}>{busy ? 'Sending…' : 'Send details'}</TagButton>
            <LinkButton onClick={onBack} disabled={busy}>Go back</LinkButton>
        </form>
    );
}

/** `children`: what the page shows for its prompt, with every way to pay. */
export function PaymentReport({ prompt, item, phone, compact, always = false, children }: {
    prompt: Pick<Prompt, 'status' | 'report' | 'reported'>;
    item: ReportItem | null;
    phone?: string | null;
    compact?: boolean;
    /** In the account: the link is there without a prompt too, but not while one is fresh. */
    always?: boolean;
    children: ReactNode;
}) {
    const [asking, setAsking] = useState(false);
    const { report } = prompt;
    if (report?.status === 'OPEN') return <ReportSent compact={compact} />;
    if (asking && item) {
        return (
            <ReportForm
                item={item} phone={phone}
                onSent={sent => { setAsking(false); prompt.reported(sent); }}
                onPaid={() => prompt.reported(report)}
                onBack={() => setAsking(false)}
            />
        );
    }
    return (
        <>
            {report && <ReportRejected report={report} />}
            {children}
            {item && mayReport(prompt, always) && <LinkButton onClick={() => setAsking(true)}>{REPORT_LINK}</LinkButton>}
        </>
    );
}
