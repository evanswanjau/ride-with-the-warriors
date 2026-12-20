import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckRow, TextField } from '../../kit';
import { kes } from '../../register/fields';
import { Card, Choice, LinkButton } from '../../register/ui';

export interface RaffleDetails {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    idNumber: string;
    gender: string;
    quantity: string;
    acceptedTerms: boolean;
    referralCode: string;
}

interface RaffleDetailsFormProps {
    data: RaffleDetails;
    onChange: (data: RaffleDetails) => void;
    errors: Record<string, string>;
    /** One ticket, from the event the server sends. */
    price: number;
    hasStoredRef?: boolean;
    /** The buyer's details are all there and valid. */
    known: boolean;
}

/** Step 1: how many tickets, and who they are for. */
const RaffleDetailsForm = ({ data, onChange, errors, price, hasStoredRef = false, known }: RaffleDetailsFormProps) => {
    const box = useRef<HTMLDivElement>(null);
    // Details we already have are shown, not asked for again. Decided once: the form must not close while someone types.
    const [editing, setEditing] = useState(!known);
    const set = (field: keyof RaffleDetails) => (value: string) => onChange({ ...data, [field]: value });

    // The button pressed is at the bottom of the screen; the first thing to fix may be far above it.
    useEffect(() => {
        if (Object.keys(errors).length) box.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    }, [errors]);

    const count = parseInt(data.quantity) || 1;

    return (
        <div ref={box} className="r27-stack">
            <Card label="Tickets">
                <div className={errors.quantity ? 'k-field k-field--err' : 'k-field'}>
                    <label htmlFor="raffle-quantity">Number of tickets <span aria-hidden="true">*</span></label>
                    <div className="r27-row">
                        <div className="r27-count">
                            <button type="button" aria-label="One ticket less" disabled={parseInt(data.quantity) <= 1 || !data.quantity}
                                onClick={() => set('quantity')(Math.max(1, count - 1).toString())}>&minus;</button>
                            <input
                                id="raffle-quantity" className="k-input" type="number" inputMode="numeric" min="1" value={data.quantity}
                                aria-invalid={errors.quantity ? true : undefined} aria-describedby="raffle-quantity-note"
                                onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === '') set('quantity')('');
                                    else {
                                        const num = parseInt(val);
                                        if (!isNaN(num)) set('quantity')(Math.max(1, num).toString());
                                    }
                                }}
                                onBlur={() => {
                                    const num = parseInt(data.quantity);
                                    if (isNaN(num) || num < 1) set('quantity')('1');
                                }}
                            />
                            <button type="button" aria-label="One ticket more" onClick={() => set('quantity')((count + 1).toString())}>+</button>
                        </div>
                        <p className="r27-amount"><b>{kes(count * price)}</b></p>
                    </div>
                    <small id="raffle-quantity-note">{errors.quantity || `${kes(price)} a ticket`}</small>
                </div>
            </Card>

            <Card label="Your details">
                {!editing ? (
                    <div className="r27-row">
                        <div className="r27-stack--tight">
                            <p className="r27-title">Your details</p>
                            <p className="r27-name">{data.firstName} {data.lastName}</p>
                            <p className="r27-text">{data.phoneNumber}</p>
                            <p className="r27-text">{data.email}</p>
                            <p className="r27-text">ID {data.idNumber}</p>
                        </div>
                        <LinkButton onClick={() => setEditing(true)} label="Change your details">Change</LinkButton>
                    </div>
                ) : (
                    <>
                        <p className="r27-title">Your details</p>
                        <div className="r27-fields">
                            <TextField label="First name" required autoComplete="given-name" value={data.firstName} error={errors.firstName} onChange={set('firstName')} />
                            <TextField label="Last name" required autoComplete="family-name" value={data.lastName} error={errors.lastName} onChange={set('lastName')} />
                            <TextField label="Email address" required type="email" inputMode="email" autoComplete="email" placeholder="name@example.com" value={data.email} error={errors.email} onChange={set('email')} />
                            <TextField label="Phone number" required type="tel" inputMode="tel" autoComplete="tel" placeholder="0712 345 678" value={data.phoneNumber} error={errors.phoneNumber} onChange={set('phoneNumber')} />
                            <TextField label="National ID or passport" required value={data.idNumber} error={errors.idNumber} onChange={set('idNumber')} />
                        </div>
                        <fieldset className="r27-opts r27-opts--pair">
                            <legend className="r27-name">Gender <span aria-hidden="true">*</span></legend>
                            <Choice name="gender" title="Male" checked={data.gender === 'male'} onChange={() => set('gender')('male')} />
                            <Choice name="gender" title="Female" checked={data.gender === 'female'} onChange={() => set('gender')('female')} />
                        </fieldset>
                        {errors.gender && <p className="k-error" role="alert">{errors.gender}</p>}
                    </>
                )}
                {/* Only when no code came with the link */}
                {!hasStoredRef && (
                    <TextField label="Referral code (optional)" value={data.referralCode} onChange={v => set('referralCode')(v.toUpperCase())} />
                )}
            </Card>

            <div>
                <CheckRow checked={data.acceptedTerms} onChange={acceptedTerms => onChange({ ...data, acceptedTerms })}>
                    I agree to the <Link to="/terms-and-conditions" target="_blank" rel="noopener" className="r27-inline">Terms and Conditions</Link> and
                    represent that I am at least 18 years of age or have parent/guardian consent.
                </CheckRow>
                {errors.acceptedTerms && <p className="k-error" role="alert">{errors.acceptedTerms}</p>}
            </div>
        </div>
    );
};

export default RaffleDetailsForm;
