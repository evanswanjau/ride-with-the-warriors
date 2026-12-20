/**
 * The payment card's pieces, shared by the entry, pay-link and raffle payment pages. The waiting
 * and failed boxes are the Donate page's (pages/forms27.css), so every payment looks the same.
 */
import type { ReactNode } from 'react';
import { Card, Eyebrow, Headline, WaitDot } from '../../kit';
import { kes } from '../fields';
import '../../pages/forms27.css';
import '../register27.css';

/** The card: what is due on top, then the state. */
export const PayCard = ({ amount, note, children }: { amount: number; note?: ReactNode; children: ReactNode }) => (
    <Card edge className="r27-pay">
        <div className="r27-amount"><span>Total Due</span><b>{kes(amount)}</b>{note && <span>{note}</span>}</div>
        {children}
    </Card>
);

/** The number to prompt. `error` says what to type, under the field. */
export const PhoneField = ({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) => (
    <div className={error ? 'k-field k-field--err' : 'k-field'}>
        <label htmlFor="mpesa-phone">M-Pesa phone number</label>
        <input
            id="mpesa-phone" className="k-input" type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678"
            value={value} onChange={e => onChange(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby="mpesa-phone-note"
        />
        <small id="mpesa-phone-note" role={error ? 'alert' : undefined}>{error || "We'll send the M-Pesa prompt here."}</small>
    </div>
);

/** A prompt is out: the PIN is the next thing to do. */
export const Waiting = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className="f27-wait" role="status">
        <Eyebrow><WaitDot /> Waiting for M-Pesa</Eyebrow>
        <Headline size="card">{title}</Headline>
        <p>{children}</p>
    </div>
);

export const PayAlert = ({ children }: { children: ReactNode }) => (
    <div className="f27-alert" role="alert">
        <strong>Payment not confirmed</strong>
        <p>{children}</p>
    </div>
);
