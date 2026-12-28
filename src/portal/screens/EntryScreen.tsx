import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { ErrorNote, TagButton, TagLink } from '../../kit';
import { mpesaPhone, mpesaPhoneProblem } from '../../register/fields';
import { bikePayment } from '../../register/pay/itemPayments';
import { isOut } from '../../register/pay/promptMachine';
import { PaymentReport } from '../../register/pay/PaymentReport';
import { PromptNote, PromptWait } from '../../register/pay/PromptWait';
import { usePrompt } from '../../register/pay/usePrompt';
import { useAuth } from '../../context/AuthContext';
import type { RiderReport } from '../../publicApi';
import { usePortalData } from '../PortalData';
import type { Entry, Rider } from '../types';
import { checkInPayload, circuitName, entryStatus, entrySubtitle, entryTitle, fmtDate, fmtKes, fullName, isPaid, liveRiders, riderStatus } from '../format';
import { LeaveTeam } from '../LeaveTeam';
import { leaveKind } from '../leaveKind';
import { ReportPayment } from '../ReportPayment';
import { beingChecked } from '../reports';
import { SplitPayments } from '../SplitPayments';
import { downloadConfirmation } from '../confirmation';
import { registerAgainPath, reviewAction } from '../EntryCard';
import { NEXT_EVENT, isPastYear } from '../event';
import { Callout, Empty, LoadState, ScreenHeader, StatusChip, errorMessage } from '../ui';

function BibCard({ entry, rider }: { entry: Entry; rider: Rider }) {
    const year = entry.eventYear;
    const status = riderStatus(entry, rider);
    const ready = isPaid(status) && !!rider.bibNumber;
    if (!ready) {
        return (
            <div className="k-card k-card--hole rp-bib rp-bib--pending">
                <div className="rp-bib-text">
                    <p className="rp-bib-event">{circuitName(entry.circuitId)}{rider.category ? ` · ${rider.category}` : ''}</p>
                    <p className="rp-bib-blank" aria-hidden>- - - -</p>
                    <p className="rp-bib-pending">{status === 'CANCELLED' ? 'Cancelled' : isPastYear(year) ? 'No bib was assigned' : 'Bib assigned after payment'}</p>
                    <p className="rp-bib-name">{fullName(rider)}</p>
                </div>
            </div>
        );
    }
    return (
        <div className="k-card k-card--hole rp-bib" data-rider-id={rider.id}>
            <div className="rp-bib-text">
                <p className="rp-bib-event">RWTW {year} · {circuitName(entry.circuitId)}</p>
                <p className="rp-bib-no" aria-label={`Bib number ${rider.bibNumber}`}>{rider.bibNumber}</p>
                <p className="rp-bib-name">{fullName(rider)}{rider.isCaptain ? ' (captain)' : ''}</p>
                <p className="rp-bib-meta">{[rider.category, isPastYear(year) ? null : 'Show this at check-in'].filter(Boolean).join(' · ')}</p>
            </div>
            <QRCodeCanvas
                value={checkInPayload(year, rider)}
                size={480}
                marginSize={4}
                className="rp-bib-qr"
                role="img"
                aria-label={`Check-in QR code for ${fullName(rider)}`}
            />
        </div>
    );
}

/** M-Pesa payment for a bike booked after the entry was paid. */
function BikeHirePay({ bikeHireId, amount, report, onPaid }: { bikeHireId: string; amount: number; report?: RiderReport | null; onPaid: () => void }) {
    const { account } = useAuth();
    const [phone, setPhone] = useState(account?.phone ? `0${account.phone.slice(3)}` : '');
    const [problem, setProblem] = useState(phone ? mpesaPhoneProblem(phone) : '');
    const prompt = usePrompt({ ...bikePayment(bikeHireId), onPaid, report });
    const { status } = prompt;

    const pay = () => {
        const wrong = mpesaPhoneProblem(phone);
        setProblem(wrong);
        if (wrong) prompt.edit();
        else void prompt.start(mpesaPhone(phone));
    };

    const pays = isOut(status) ? <PromptWait prompt={prompt} onSend={pay} compact /> : (
        <form className="k-field" onSubmit={e => { e.preventDefault(); pay(); }}>
            <label htmlFor={`mpesa-${bikeHireId}`}>M-Pesa number</label>
            <div className="rp-inline">
                <input id={`mpesa-${bikeHireId}`} className="k-input" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={e => { setPhone(e.target.value); setProblem(''); }} required />
                <TagButton type="submit" waiting={status === 'sending'}>Pay {fmtKes(amount)}</TagButton>
            </div>
            {problem ? <p className="k-error" role="status">{problem}</p> : <PromptNote prompt={prompt} />}
        </form>
    );
    return <div className="rp-stack rp-bikepay"><PaymentReport prompt={prompt} item={{ bikeHireId }} phone={phone} always compact>{pays}</PaymentReport></div>;
}

function BikeRow({ entry, rider, onChange }: { entry: Entry; rider: Rider; onChange: () => void }) {
    const { apiFetch } = useAuth();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    // Bikes can only be booked or paid for the coming ride.
    const past = isPastYear(entry.eventYear);
    const owner = entry.role === 'owner' && !past;
    const bike = rider.bikeHire;

    const hire = async () => {
        setBusy(true);
        setError('');
        const res = await apiFetch('/me/bike-hire', { method: 'POST', body: JSON.stringify({ registrationId: rider.id }) });
        setBusy(false);
        if (!res.ok) {
            setError(await errorMessage(res, 'Could not book the bike.'));
            return;
        }
        onChange();
    };

    let status: React.ReactNode;
    if (bike?.status === 'PAID') status = <StatusChip status="PAID" />;
    else if (bike && past) status = <StatusChip status={bike.status} />;
    else if (bike && riderStatus(entry, rider) === 'UNPAID') status = <span className="rp-sub">Paid with the entry</span>;
    else if (bike) status = <StatusChip status="PENDING" />;
    else if (owner && entry.status !== 'CANCELLED' && !beingChecked(entry.paymentReport) && !(entry.splitStartedAt && rider.status === 'UNPAID')) {
        status = (
            <TagButton small variant="outline" waiting={busy} onClick={hire}>{busy ? 'Booking…' : 'Hire a bike'}</TagButton>
        );
    } else status = <span className="rp-sub">—</span>;

    return (
        <li className="rp-row">
            <div className="rp-row-main">
                <p className="rp-row-title">{fullName(rider)}</p>
                <p className="rp-sub">
                    {bike?.status === 'PAID' ? (past ? `Bike hired · ${fmtKes(bike.amount)}` : 'Bike hired · collect it at the start village') : bike ? `Bike booked · ${fmtKes(bike.amount)}` : 'Own bike'}
                </p>
            </div>
            {status}
            {bike?.status === 'PENDING' && owner && isPaid(riderStatus(entry, rider)) && (
                <div className="rp-row-full"><BikeHirePay bikeHireId={bike.id} amount={bike.amount} report={bike.paymentReport} onPaid={onChange} /></div>
            )}
            {error && <div className="rp-row-full"><ErrorNote message={error} /></div>}
        </li>
    );
}

/** What a member registered by someone else reads about the payment, when there is nothing for them to pay. */
function memberNote(entry: Entry): string {
    const status = entryStatus(entry);
    const share = !!entry.splitStartedAt;
    if (status === 'CANCELLED') return entry.status === 'CANCELLED' && !share ? 'This entry is cancelled.' : 'Your place on this entry is cancelled.';
    if (isPaid(status)) return share ? 'Your share is paid.' : 'Paid by the person who registered you. Ask them for the receipt.';
    if (isPastYear(entry.eventYear)) return share ? 'Your share was not paid.' : 'This entry was not paid.';
    return 'The person who registered you has not paid yet. You get your bib after payment.';
}

const EntryScreen = () => {
    const { groupId } = useParams();
    const { history, draft, registeredNext, loading, error, reload } = usePortalData();
    const entry = history?.registrations.find(e => e.groupId === groupId);

    if (!history || !entry) {
        return (
            <>
                <ScreenHeader title="Entry" back="/account/entries" />
                <div className="rp-page">
                    <LoadState />
                    {!loading && !error && (
                        <Empty>
                            <p>We couldn't find that entry for {history?.year ?? 'this year'}.</p>
                            <TagLink to="/account/entries" variant="outline">Back to entries</TagLink>
                        </Empty>
                    )}
                </div>
            </>
        );
    }

    const past = isPastYear(entry.eventYear);
    // While there is something to pay, the payment comes before the bibs it unlocks.
    const status = entryStatus(entry);
    const cancelled = status === 'CANCELLED';
    const payable = status === 'UNPAID' && !past;
    const riders = liveRiders(entry);
    const owner = entry.role === 'owner';
    const review = reviewAction(entry, draft);
    const leaving = leaveKind(entry, draft);
    // The server keeps an entry as it is while a payment for it is being checked.
    const checking = [entry, ...riders].some(x => beingChecked(x.paymentReport));

    const bibs = (
        <section className="rp-stack" aria-labelledby="rp-bibs">
            <h2 id="rp-bibs" className="rp-h2">{riders.length > 1 ? 'Bibs' : 'Bib'} &amp; check-in</h2>
            {entry.riders.map(r => <BibCard key={r.id} entry={entry} rider={r} />)}
        </section>
    );
    const bikes = riders.length > 0 && (
        <section className="rp-stack" aria-labelledby="rp-bikes">
            <h2 id="rp-bikes" className="rp-h2">Bike hire</h2>
            <ul className="rp-list">
                {riders.map(r => <BikeRow key={r.id} entry={entry} rider={r} onChange={reload} />)}
            </ul>
        </section>
    );
    const side = (
        <div className="rp-stack rp-stack--wide">
            {!payable && bikes}
            <section className="rp-stack" aria-labelledby="rp-payment">
                <h2 id="rp-payment" className="rp-h2">Payment</h2>
                <div className="k-card rp-stack rp-pay">
                    {review ? (
                        <>
                            <Callout kind="warn">
                                {review.label === 'Confirm entry' ? 'Nothing to pay: confirm the entry to get your bibs.' : review.label === 'Send payment links' ? 'Each rider pays for themselves: send them their payment links.' : 'This entry is not finished yet: see what it still needs.'}
                            </Callout>
                            <TagLink to={review.to} full>{review.label}</TagLink>
                        </>
                    ) : owner && entry.splitStartedAt && !cancelled ? (
                        <SplitPayments entry={entry} past={past} />
                    ) : payable && entry.splitStartedAt ? (
                        <ReportPayment item={{ registrationId: riders[0].id }} report={riders[0].paymentReport}>
                            <Callout kind="warn">Each rider of this team pays their own share. Pay yours to get your bib.</Callout>
                            <TagLink to={`/payment/${riders[0].id}`} full>Pay your share</TagLink>
                        </ReportPayment>
                    ) : payable && owner && entry.paymentRegistrationId ? (
                        <ReportPayment item={{ registrationId: entry.paymentRegistrationId }} report={entry.paymentReport}>
                            <Callout kind="warn">
                                Not paid yet{entry.totalAmount != null ? `: ${fmtKes(entry.totalAmount)}` : ''}. Pay by M-Pesa to keep your places and get your bibs.
                            </Callout>
                            <TagLink to={`/payment/${entry.paymentRegistrationId}`} full>Pay {entry.totalAmount != null ? fmtKes(entry.totalAmount) : 'now'}</TagLink>
                        </ReportPayment>
                    ) : owner ? (
                        <div className="rp-row rp-row--flat">
                            <div className="rp-row-main">
                                <p className="rp-amount">{entry.totalAmount != null ? fmtKes(entry.totalAmount) : '—'}</p>
                                <p className="rp-sub">Entry fee{entry.riders.some(r => r.bikeHire) ? ' incl. bike hire booked before payment' : ''}</p>
                            </div>
                            <StatusChip status={status} />
                        </div>
                    ) : (
                        <p className="rp-sub">{memberNote(entry)}</p>
                    )}
                </div>
            </section>
            {payable && bikes}

            {isPaid(status) && (
                <TagButton variant="outline" full onClick={() => downloadConfirmation(entry)}>Download confirmation (PDF)</TagButton>
            )}
            {leaving && !checking && <LeaveTeam entry={entry} kind={leaving} onLeft={() => void reload()} />}
            {past && !registeredNext && (
                <TagLink to={registerAgainPath(entry)} full>Register for {NEXT_EVENT.year}</TagLink>
            )}
        </div>
    );

    return (
        <>
            <ScreenHeader title={entryTitle(entry)} back="/account/entries">
                <p>{entrySubtitle(entry)} · Registered {fmtDate(entry.createdAt)}</p>
                <StatusChip status={status} />
            </ScreenHeader>
            <div className="rp-page">
                {past && (
                    <Callout kind="info">
                        RWTW {entry.eventYear} is over. This entry is kept exactly as it was, so it can't be changed.
                    </Callout>
                )}

                <div className="rp-split">
                    {payable ? side : bibs}
                    {payable ? bibs : side}
                </div>
            </div>
        </>
    );
};

export default EntryScreen;
