import { Link } from 'react-router-dom';
import { BibTag, TagLink } from '../kit';
import type { Draft } from '../publicApi';
import type { Entry, History } from './types';
import { entryStatus, entrySubtitle, entryTitle, fmtKes, fullName, isPaid, liveRiders, riderStatus } from './format';
import { NEXT_EVENT, isPastYear } from './event';
import { beingChecked } from './reports';
import { StatusChip } from './ui';

/** Link to an entry's page; the year makes it open the right year after a reload. */
// eslint-disable-next-line react-refresh/only-export-components
export const entryPath = (e: Entry) => `/account/entries/${encodeURIComponent(e.groupId)}?year=${e.eventYear}`;

/**
 * Where "Register for 2027" goes from a past entry: the registration flow starts the new draft
 * from it (POST /entries/draft/copy), so its riders come back prefilled.
 */
// eslint-disable-next-line react-refresh/only-export-components
export const registerAgainPath = (e: Entry) => `/register?from=${encodeURIComponent(e.groupId)}`;

/** What the account page needs of the open draft (GET /entries/draft). */
export type OpenDraft = Pick<Draft, 'id' | 'ready' | 'isMilitary' | 'payMode' | 'pricing'> & { riders: Pick<Draft['riders'][number], 'id' | 'riderProfileId'>[] };

/**
 * An unpaid entry that is the open draft and has nothing to pay (a military entry) or
 * has riders paying for themselves (links not sent yet) or is not ready (open invites, missing details): it is settled on its review
 * step, not on the payment page, which would refuse it.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function reviewAction(e: Entry, draft: OpenDraft | null | undefined): { label: string; to: string } | null {
    if (!draft || e.status !== 'UNPAID' || e.role !== 'owner' || isPastYear(e.eventYear) || e.registrationGroupId !== draft.id) return null;
    const to = draft.isMilitary ? '/military/register/review' : '/register/review';
    if (!draft.ready) return { label: 'Finish your entry', to };
    if ((draft.pricing?.totalAmount ?? 0) === 0) return { label: 'Confirm entry', to };
    if (e.type === 'team' && draft.payMode === 'EACH') return { label: 'Send payment links', to };
    return null;
}

/**
 * The one thing to do next for an entry, shown as the card's main button. A past year's
 * entry is read-only: no paying or booking, only "register for the next ride" when the
 * account has no entry for it yet (`registeredNext`).
 */
// eslint-disable-next-line react-refresh/only-export-components
export function nextAction(e: Entry, registeredNext = false, draft?: OpenDraft | null): { label: string; to: string; primary: boolean } {
    const detail = entryPath(e);
    const review = reviewAction(e, draft);
    if (review) return { ...review, primary: true };
    if (isPastYear(e.eventYear)) {
        return registeredNext
            ? { label: 'View entry', to: detail, primary: false }
            : { label: `Register for ${NEXT_EVENT.year}`, to: registerAgainPath(e), primary: true };
    }
    if (entryStatus(e) === 'CANCELLED') return { label: 'View entry', to: detail, primary: false };
    const riders = liveRiders(e);
    if (e.status === 'UNPAID' && (beingChecked(e.paymentReport) || (e.splitStartedAt && e.role !== 'owner' && beingChecked(riders[0]?.paymentReport)))) {
        return { label: 'View entry', to: detail, primary: false };
    }
    if (e.status === 'UNPAID' && e.splitStartedAt) {
        return e.role === 'owner'
            ? { label: 'See who has paid', to: detail, primary: true }
            : { label: 'Pay your share', to: `/payment/${riders[0]?.id}`, primary: true };
    }
    if (e.status === 'UNPAID' && e.role === 'owner' && e.paymentRegistrationId) {
        return { label: `Pay ${e.totalAmount != null ? fmtKes(e.totalAmount) : 'now'}`, to: `/payment/${e.paymentRegistrationId}`, primary: true };
    }
    if (isPaid(e.status) && e.role === 'owner' && riders.some(r => r.bikeHire?.status === 'PENDING' && !beingChecked(r.bikeHire.paymentReport))) {
        return { label: 'Pay for bike hire', to: detail, primary: true };
    }
    if (isPaid(e.status) && riders.some(r => r.bibNumber)) {
        return { label: riders.length > 1 ? 'Show bibs' : 'Show bib', to: detail, primary: false };
    }
    return { label: 'View entry', to: detail, primary: false };
}

/**
 * True when the account has an entry for the next ride that is not cancelled. `next` is that
 * year's history: the list of years is not enough, as the server also counts cancelled entries,
 * raffle tickets and donations. While it is not known, true: better no button than a second entry.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function hasNextYear(shown: History | null, next: History | null): boolean {
    if (!shown?.years.includes(NEXT_EVENT.year)) return false;
    const history = shown.year === NEXT_EVENT.year ? shown : next;
    return !history || history.registrations.some(e => entryStatus(e) !== 'CANCELLED');
}

/**
 * The entry whose button is the screen's one main button: the first with something to do,
 * otherwise the first on the list.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function mainEntry(entries: Entry[], registeredNext: boolean, draft?: OpenDraft | null): Entry | undefined {
    return entries.find(e => nextAction(e, registeredNext, draft).primary) ?? entries[0];
}

export function EntryCard({ entry, main, registeredNext, draft }: { entry: Entry; main: boolean; registeredNext: boolean; draft?: OpenDraft | null }) {
    const next = nextAction(entry, registeredNext, draft);
    const status = entryStatus(entry);
    const waiting = !isPastYear(entry.eventYear) && status !== 'CANCELLED';
    return (
        <article className={`k-card rp-entry${main ? ' k-card--edge' : ''}`} aria-label={entryTitle(entry)}>
            <div className="rp-entry-head">
                <div>
                    <h3 className="rp-title">{entryTitle(entry)}</h3>
                    <p className="rp-sub">{entrySubtitle(entry)}</p>
                </div>
                <StatusChip status={status} />
            </div>
            <ul className="rp-list" aria-label="Riders">
                {entry.riders.map(r => (
                    <li key={r.id} className="rp-row">
                        <div className="rp-row-main">
                            <p className="rp-row-title">{fullName(r)}</p>
                            {r.category && <p className="rp-sub">{r.category}</p>}
                        </div>
                        {riderStatus(entry, r) === 'CANCELLED' ? status !== 'CANCELLED' && <StatusChip status="CANCELLED" />
                            : (r.bibNumber || waiting) && <BibTag number={r.bibNumber} caption={r.bibNumber ? 'Bib' : undefined} />}
                    </li>
                ))}
            </ul>
            <div className="rp-entry-foot">
                <TagLink to={next.to} variant={main ? 'main' : 'outline'}>{next.label}</TagLink>
                <Link to={entryPath(entry)} className="rp-linkbtn">Details</Link>
            </div>
        </article>
    );
}

/** Event-year buttons. Hidden when the account only has one year. */
export function YearSwitch({ years, year, onChange }: { years: number[]; year: number | null; onChange: (y: number) => void }) {
    if (years.length < 2) return null;
    return (
        <div className="rp-years" role="group" aria-label="Event year">
            {years.map(y => (
                <button key={y} type="button" aria-pressed={y === year} onClick={() => onChange(y)}>{y}</button>
            ))}
        </div>
    );
}
