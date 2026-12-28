/**
 * Family entry: the guardian (the account holder) first, then a card per child with four
 * fields. The children's emergency contact is the guardian; their category (Cubs, Champs, ...)
 * comes from the server, worked out from age on ride day, and says who is a child.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { TagButton } from '../../kit';
import { entriesApi, publicApi, type DraftRider, type Gender } from '../../publicApi';
import { useDraft } from '../DraftContext';
import { CHILD_TSHIRT_SIZES, childCategoriesOf, fullName, GENDERS, headerChange, isFamilyChild, isKenyanPhone, PHONE_HINT, RELATIONSHIPS, splitName } from '../fields';
import { Card, ErrorNote, LinkButton, MissingList, SelectField, TextField } from '../ui';
import { usePendingForm } from './pendingForms';
import { AddRider, CategoryChip, RiderCard } from './RiderCard';
import { SavedRiders } from './SavedRiders';
import { useOwnForm } from './useOwnForm';
import { useSavedRiders } from './useSavedRiders';

function GuardianCard() {
    const { account } = useAuth();
    const { draft, save, busy } = useDraft();
    const [relationship, setRelationship] = useState(draft?.guardian?.relationship ?? '');
    const [phone, setPhone] = useState(draft?.guardian?.phone ?? account?.phone ?? '');
    const [phoneError, setPhoneError] = useState('');
    const saved = draft?.guardian?.relationship === (relationship || null) && draft?.guardian?.phone === (phone.replace(/\s+/g, '') || null);

    const form = useRef<HTMLFormElement>(null);

    const run = async (): Promise<boolean> => {
        if (!draft) return false;
        const badPhone = phone.trim() !== '' && !isKenyanPhone(phone);
        setPhoneError(badPhone ? PHONE_HINT : '');
        if (badPhone) return false;
        return await save(() => entriesApi.saveHeader(headerChange(draft, { guardian: { relationship: relationship || null, phone: phone.replace(/\s+/g, '') || null } }))) !== null;
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        void run();
    };
    usePendingForm(form, () => !saved && (relationship !== '' || phone.trim() !== ''), run);

    return (
        <Card label="Guardian">
            <p className="r27-title">Guardian: {draft?.guardian?.name || `${account?.firstName ?? ''} ${account?.lastName ?? ''}`}</p>
            <p className="r27-text">You are the children's emergency contact on ride day.</p>
            <form ref={form} className="r27-stack" onSubmit={submit}>
                <div className="r27-fields">
                    <SelectField label="Relationship to the children" value={relationship} onChange={setRelationship} options={RELATIONSHIPS} required />
                    <TextField label="Your phone number" type="tel" inputMode="tel" value={phone} onChange={setPhone} placeholder="0712 345 678" error={phoneError} required />
                </div>
                <div className="r27-actions">
                    <TagButton type="submit" variant="outline" disabled={busy || saved}>{saved ? 'Saved' : 'Save guardian'}</TagButton>
                </div>
            </form>
        </Card>
    );
}

/** One child: name, date of birth, gender, T-shirt size. */
function ChildCard({ child, onDone }: { child?: DraftRider; onDone?: () => void }) {
    const { account } = useAuth();
    const { draft, save, busy } = useDraft();
    const [name, setName] = useState(child ? fullName(child) : '');
    const [dob, setDob] = useState(child?.dob?.slice(0, 10) ?? '');
    const [gender, setGender] = useState<string>(child?.gender ?? '');
    const [tshirtSize, setTshirtSize] = useState(child?.tshirtSize ?? '');
    const [localError, setLocalError] = useState('');
    const label = child ? fullName(child) : 'New child';
    const missing = child ? (draft?.missing ?? []).filter(m => m.riderId === child.id) : [];
    const form = useRef<HTMLFormElement>(null);
    const [start] = useState(() => ({ name, dob, gender, tshirtSize }));

    const run = async (): Promise<boolean> => {
        const { firstName, lastName } = splitName(name, account?.lastName ?? '');
        if (!firstName || !lastName) { setLocalError("Add the child's name."); return false; }
        setLocalError('');
        const fields = { firstName, lastName, dob: dob || null, gender: gender === 'male' || gender === 'female' ? gender as Gender : null, tshirtSize: tshirtSize || null };
        const ok = await save(() => (child ? entriesApi.editRider(child.id, fields) : entriesApi.addRider(fields))) !== null;
        if (ok) onDone?.();
        return ok;
    };
    const submit = (e: FormEvent) => {
        e.preventDefault();
        void run();
    };
    usePendingForm(form, () => name !== start.name || dob !== start.dob || gender !== start.gender || tshirtSize !== start.tshirtSize, run);

    return (
        <article className="k-card r27-card" aria-label={label}>
            <div className="r27-row">
                <p className="r27-name">{label}</p>
                {child && <CategoryChip rider={child} />}
            </div>
            <MissingList missing={missing} title={`${child?.firstName ?? 'This child'} still needs`} />
            <form ref={form} className="r27-stack" onSubmit={submit}>
                <div className="r27-fields">
                    <TextField label="Child's name" value={name} onChange={setName} placeholder={`e.g. Amani ${account?.lastName ?? ''}`.trim()} required />
                    <TextField label="Date of birth" type="date" value={dob} onChange={setDob} max={new Date().toISOString().slice(0, 10)} required />
                    <SelectField label="Gender" value={gender} onChange={setGender} options={GENDERS} required />
                    <SelectField label="T-shirt size" value={tshirtSize} onChange={setTshirtSize} options={CHILD_TSHIRT_SIZES} required />
                </div>
                <ErrorNote message={localError} />
                <div className="r27-actions">
                    <TagButton type="submit" variant="outline" disabled={busy}>{child ? 'Save child' : 'Add child'}</TagButton>
                    {child
                        ? <LinkButton disabled={busy} onClick={() => void save(() => entriesApi.removeRider(child.id))}>Remove</LinkButton>
                        : <LinkButton onClick={onDone}>Cancel</LinkButton>}
                </div>
            </form>
        </article>
    );
}

const FamilyRiders = () => {
    const { draft } = useDraft();
    const saved = useSavedRiders();
    const me = useOwnForm(saved);
    const [adding, setAdding] = useState(false);
    const [childCategories, setChildCategories] = useState<string[] | null>(null);
    useEffect(() => {
        let live = true;
        publicApi.priceList().then(r => { if (live) setChildCategories(childCategoriesOf(r.categories)); }).catch(() => undefined);
        return () => { live = false; };
    }, []);
    const riders = draft?.riders ?? [];
    const children = riders.filter(r => isFamilyChild(r, childCategories));
    const adults = riders.filter(r => !isFamilyChild(r, childCategories));

    return (
        <div className="r27-stack">
            <GuardianCard />
            <SavedRiders riders={saved} title="Riders from before" />
            {adults.map(r => <RiderCard key={r.id} rider={r} />)}
            {children.map(c => <ChildCard key={`${c.id}-${c.firstName}-${c.dob ?? ''}`} child={c} />)}
            {adding ? <ChildCard onDone={() => setAdding(false)} /> : (
                <div className="r27-actions">
                    <TagButton variant="outline" onClick={() => setAdding(true)}>+ Add a child</TagButton>
                    <AddRider label="Add an adult rider" initial={adults.length === 0 ? me : undefined} />
                </div>
            )}
        </div>
    );
};

export default FamilyRiders;
