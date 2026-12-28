import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LuLock } from 'react-icons/lu';
import { entriesApi, meApi, PublicApiError, type RiderFields, type SavedRider } from '../../publicApi';
import { usePortalData } from '../PortalData';
import { ridersOf } from './RidersScreen';
import { entryPath } from '../EntryCard';
import { isPastYear } from '../event';
import type { Rider } from '../types';
import { circuitName, dobInput, fmtDob, fmtKes, fullName, riderStatus } from '../format';
import { ErrorNote, Sheet, TagButton, TagLink } from '../../kit';
import { Callout, Empty, LoadState, ScreenHeader, StatusChip } from '../ui';

type Field = 'dob' | 'gender' | 'tshirt' | 'emergency';

/** The details shown and edited: the saved rider's, or for a past year the entry's own. */
type Details = Pick<Rider, 'firstName' | 'lastName' | 'dob' | 'gender' | 'tshirtSize' | 'emergencyContactName' | 'emergencyPhone'>;

const TSHIRT_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

/**
 * Edits the saved rider. A paid entry keeps the details it was made with; the screen also
 * updates the rider's row on the open (unpaid) draft.
 */
function EditSheet({ field, rider, profileId, onClose, onSaved }: {
    field: Field; rider: Details; profileId: string; onClose: () => void; onSaved: (r: SavedRider, changes: Partial<RiderFields>) => void;
}) {
    const [dob, setDob] = useState(dobInput(rider.dob));
    const [dobConfirmed, setDobConfirmed] = useState(false);
    const [gender, setGender] = useState(rider.gender ?? '');
    const [tshirt, setTshirt] = useState(rider.tshirtSize ?? '');
    const [ecName, setEcName] = useState(rider.emergencyContactName ?? '');
    const [ecPhone, setEcPhone] = useState(rider.emergencyPhone ?? '');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const titles: Record<Field, string> = { dob: 'Date of birth', gender: 'Gender', tshirt: 'T-shirt size', emergency: 'Emergency contact' };

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        const body =
            field === 'dob' ? { dob } :
            field === 'gender' ? { gender } :
            field === 'tshirt' ? { tshirtSize: tshirt } :
            { emergencyContactName: ecName.trim() || null, emergencyPhone: ecPhone.trim() || null };
        setBusy(true);
        setError('');
        try {
            onSaved((await meApi.editSavedRider(profileId, body as Partial<RiderFields>)).rider, body as Partial<RiderFields>);
        } catch (e) {
            setError(e instanceof PublicApiError && e.status === 404 ? "You can't change this rider's details. Ask the person who registered them." : e instanceof Error ? e.message : 'Could not save. Please try again.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <Sheet title={titles[field]} onClose={onClose}>
            <form className="rp-stack" onSubmit={save}>
                <p className="rp-sub">{fullName(rider)}</p>
                {field === 'dob' && (
                    <>
                        <Callout kind="warn">
                            <strong>This must match the date on the rider's ID or birth certificate.</strong> We check it at check-in, and riders whose details don't match won't be allowed to ride. Categories are set by age on race day.
                        </Callout>
                        <div className="k-field">
                            <label htmlFor="rp-dob">Date of birth</label>
                            <input id="rp-dob" className="k-input" type="date" max={new Date().toISOString().slice(0, 10)} value={dob} onChange={e => setDob(e.target.value)} required />
                        </div>
                        <label className="k-check">
                            <input type="checkbox" checked={dobConfirmed} onChange={e => setDobConfirmed(e.target.checked)} />
                            <span>I confirm this matches the rider's ID or birth certificate.</span>
                        </label>
                    </>
                )}
                {field === 'gender' && (
                    <div className="k-field">
                        <label htmlFor="rp-gender">Gender</label>
                        <span className="k-select"><select id="rp-gender" className="k-input" value={gender} onChange={e => setGender(e.target.value)} required>
                            <option value="" disabled>Choose</option>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                        </select></span>
                    </div>
                )}
                {field === 'tshirt' && (
                    <div className="k-field">
                        <label htmlFor="rp-tshirt">T-shirt size</label>
                        <span className="k-select"><select id="rp-tshirt" className="k-input" value={tshirt} onChange={e => setTshirt(e.target.value)} required>
                            <option value="" disabled>Choose</option>
                            {[...new Set([...TSHIRT_SIZES, ...(rider.tshirtSize ? [rider.tshirtSize] : [])])].map(s => <option key={s} value={s}>{s}</option>)}
                        </select></span>
                    </div>
                )}
                {field === 'emergency' && (
                    <>
                        <div className="k-field">
                            <label htmlFor="rp-ec-name">Name</label>
                            <input id="rp-ec-name" className="k-input" autoComplete="off" value={ecName} onChange={e => setEcName(e.target.value)} />
                        </div>
                        <div className="k-field">
                            <label htmlFor="rp-ec-phone">Phone</label>
                            <input id="rp-ec-phone" className="k-input" type="tel" inputMode="tel" autoComplete="off" placeholder="0712 345 678" value={ecPhone} onChange={e => setEcPhone(e.target.value)} />
                        </div>
                    </>
                )}
                <ErrorNote message={error} />
                <TagButton type="submit" full waiting={busy} disabled={field === 'dob' && !dobConfirmed}>
                    {busy ? 'Saving…' : field === 'dob' ? 'Save date of birth' : 'Save'}
                </TagButton>
            </form>
        </Sheet>
    );
}

function DetailRow({ label, value, onEdit, locked }: { label: string; value: React.ReactNode; onEdit?: () => void; locked?: boolean }) {
    return (
        <li className="rp-row">
            <div className="rp-row-main">
                <p className="rp-sub">{label}</p>
                <p className="rp-row-title">{value}</p>
            </div>
            {locked ? (
                <span className="rp-lock"><LuLock size={16} aria-hidden /> Locked</span>
            ) : onEdit ? (
                <button type="button" className="rp-linkbtn" onClick={onEdit} aria-label={`Edit ${label.toLowerCase()}`}>Edit</button>
            ) : null}
        </li>
    );
}

/** The account's saved rider behind an entry row, when the account owns it. */
function useSavedRider(profileId: string | null | undefined, skip: boolean) {
    const [profile, setProfile] = useState<SavedRider | null>(null);
    const [checked, setChecked] = useState(false);
    useEffect(() => {
        if (!profileId || skip) return;
        let live = true;
        meApi.savedRiders()
            .then(r => { if (live) setProfile(r.riders.find(p => p.id === profileId) ?? null); })
            .catch(() => undefined)
            .finally(() => { if (live) setChecked(true); });
        return () => { live = false; };
    }, [profileId, skip]);
    return { profile, setProfile, checked: checked || !profileId || skip };
}

const RiderScreen = () => {
    const { riderId } = useParams();
    const { history, draft, loading, error, reload } = usePortalData();
    const [editing, setEditing] = useState<Field | null>(null);
    const [toast, setToast] = useState('');
    const found = history ? ridersOf(history.registrations).find(r => r.rider.id === riderId) : undefined;
    // A past year's entry keeps the details it was made with.
    const past = found ? isPastYear(found.entry.eventYear) : true;
    const { profile, setProfile, checked } = useSavedRider(found?.rider.riderProfileId, past);

    if (!found) {
        return (
            <>
                <ScreenHeader title="Rider" back="/account/riders" />
                <div className="rp-page">
                    <LoadState />
                    {!loading && !error && (
                        <Empty>
                            <p>We couldn't find that rider.</p>
                            <TagLink to="/account/riders" variant="outline">Back to riders</TagLink>
                        </Empty>
                    )}
                </div>
            </>
        );
    }

    const { rider, entry } = found;
    const cancelled = riderStatus(entry, rider) === 'CANCELLED';
    const shown: Details = profile && !past ? profile : rider;
    const editable = !past && !cancelled && !!profile;
    const edit = (f: Field) => (editable ? () => setEditing(f) : undefined);

    /** Saved to My riders; the same change goes to the rider's row on the open draft, which is re-priced. */
    const saved = async (p: SavedRider, changes: Partial<RiderFields>) => {
        setEditing(null);
        setProfile(p);
        const row = draft?.riders.find(r => r.riderProfileId === p.id);
        if (!row) { setToast('Saved'); return; }
        try {
            const now = (await entriesApi.editRider(row.id, changes)).draft.riders.find(r => r.id === row.id);
            setToast(now ? `Saved. Your unpaid entry now: ${now.category ?? 'category to follow'} · ${fmtKes(now.amount)}.` : 'Saved');
        } catch (e) {
            setToast(`Saved to My riders, but the unpaid entry was not changed: ${e instanceof Error ? e.message : 'please try again'}.`);
        }
        await reload();
    };

    return (
        <>
            <ScreenHeader title={fullName(rider)} back="/account/riders">
                <p>RWTW {history!.year} · {circuitName(entry.circuitId)}{rider.category ? ` · ${rider.category}` : ''}{rider.bibNumber && !cancelled ? ` · Bib ${rider.bibNumber}` : ''}</p>
                <StatusChip status={riderStatus(entry, rider)} />
            </ScreenHeader>
            <div className="rp-page">
                {toast && <Callout kind="ok">{toast}</Callout>}

                <section className="rp-stack" aria-labelledby="rp-details">
                    <h2 id="rp-details" className="rp-h2">Details</h2>
                    <ul className="rp-list rp-details">
                        <DetailRow label="Name" value={fullName(rider)} />
                        <DetailRow label="National ID or passport number" value="On file" locked />
                        <DetailRow label="Date of birth" value={fmtDob(shown.dob)} onEdit={edit('dob')} />
                        <DetailRow label="Gender" value={shown.gender ? shown.gender.charAt(0).toUpperCase() + shown.gender.slice(1) : 'Not set'} onEdit={edit('gender')} />
                        <DetailRow label="T-shirt size" value={shown.tshirtSize ?? 'Not set'} onEdit={edit('tshirt')} />
                        <DetailRow
                            label="Emergency contact"
                            value={shown.emergencyContactName || shown.emergencyPhone ? [shown.emergencyContactName, shown.emergencyPhone].filter(Boolean).join(' · ') : 'Not set'}
                            onEdit={edit('emergency')}
                        />
                    </ul>
                    <Callout kind="info">
                        The ID number and name can't be changed here because they're tied to the entry and event insurance.
                        If either is wrong, <Link to="/contact" className="rp-inline-link">contact the organisers</Link> with a photo of the ID.
                    </Callout>
                    {past ? (
                        <p className="rp-sub">These are the details from the RWTW {entry.eventYear} entry, kept as they were. They can't be changed.</p>
                    ) : cancelled ? (
                        <p className="rp-sub">{rider.firstName}'s place on this entry is cancelled, so these details can't be changed.</p>
                    ) : editable ? (
                        <p className="rp-sub">These are {rider.firstName}'s saved details, used for every new entry. An unpaid entry takes the change too; an entry that is already paid keeps the details it was made with.</p>
                    ) : checked && <p className="rp-sub">You can't change this rider's details. Ask the person who registered them.</p>}
                </section>

                <TagLink to={entryPath(entry)} variant="outline" className="rp-start">View entry</TagLink>
            </div>
            {editing && profile && (
                <EditSheet
                    field={editing}
                    rider={shown}
                    profileId={profile.id}
                    onClose={() => setEditing(null)}
                    onSaved={(p, changes) => void saved(p, changes)}
                />
            )}
        </>
    );
};

export default RiderScreen;
