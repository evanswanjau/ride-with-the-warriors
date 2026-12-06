/**
 * Family entry: the guardian (the account holder) first, then a card per child with four
 * fields. The children's emergency contact is the guardian; their category (Cubs, Champs, ...)
 * comes from the server, worked out from age on ride day, and says who is a child.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { entriesApi, publicApi, type DraftRider, type Gender } from '../../publicApi';
import { useDraft } from '../DraftContext';
import { CHILD_TSHIRT_SIZES, childCategoriesOf, fullName, GENDERS, headerChange, isFamilyChild, RELATIONSHIPS, splitName } from '../fields';
import { Card, ErrorNote, MissingList, SelectField, TextField } from '../ui';
import { AddRider, CategoryChip, RiderCard } from './RiderCard';
import { SavedRiders } from './SavedRiders';

function GuardianCard() {
    const { account } = useAuth();
    const { draft, save, busy } = useDraft();
    const [relationship, setRelationship] = useState(draft?.guardian?.relationship ?? '');
    const [phone, setPhone] = useState(draft?.guardian?.phone ?? account?.phone ?? '');
    const saved = draft?.guardian?.relationship === (relationship || null) && draft?.guardian?.phone === (phone.replace(/\s+/g, '') || null);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!draft) return;
        void save(() => entriesApi.saveHeader(headerChange(draft, { guardian: { relationship: relationship || null, phone: phone.replace(/\s+/g, '') || null } })));
    };

    return (
        <Card label="Guardian">
            <p className="rg-card-title">Guardian: {draft?.guardian?.name || `${account?.firstName ?? ''} ${account?.lastName ?? ''}`}</p>
            <p className="rg-text">You are the children's emergency contact on ride day.</p>
            <form className="rg-stack" onSubmit={submit}>
                <div className="rd4-grid">
                    <SelectField label="Relationship to the children" value={relationship} onChange={setRelationship} options={RELATIONSHIPS} required />
                    <TextField label="Your phone number" type="tel" inputMode="tel" value={phone} onChange={setPhone} placeholder="0712 345 678" required />
                </div>
                <div className="rg-actions">
                    <button type="submit" className="rd4-cta-btn" disabled={busy || saved}><span className="rd4-cta-shimmer" /><span>{saved ? 'Saved' : 'Save guardian'}</span></button>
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

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const { firstName, lastName } = splitName(name, account?.lastName ?? '');
        if (!firstName || !lastName) { setLocalError("Add the child's name."); return; }
        setLocalError('');
        const fields = { firstName, lastName, dob: dob || null, gender: gender === 'male' || gender === 'female' ? gender as Gender : null, tshirtSize: tshirtSize || null };
        const ok = await save(() => (child ? entriesApi.editRider(child.id, fields) : entriesApi.addRider(fields)));
        if (ok) onDone?.();
    };

    return (
        <article className="rd4-card rg-card" aria-label={label}>
            <div className="rg-row">
                <p className="rg-text rg-strong">{label}</p>
                {child && <CategoryChip rider={child} />}
            </div>
            <MissingList missing={missing} title={`${child?.firstName ?? 'This child'} still needs`} />
            <form className="rg-stack" onSubmit={submit}>
                <div className="rd4-grid">
                    <TextField label="Child's name" value={name} onChange={setName} placeholder={`e.g. Amani ${account?.lastName ?? ''}`.trim()} required />
                    <TextField label="Date of birth" type="date" value={dob} onChange={setDob} max={new Date().toISOString().slice(0, 10)} required />
                    <SelectField label="Gender" value={gender} onChange={setGender} options={GENDERS} required />
                    <SelectField label="T-shirt size" value={tshirtSize} onChange={setTshirtSize} options={CHILD_TSHIRT_SIZES} required />
                </div>
                <ErrorNote message={localError} />
                <div className="rg-actions">
                    <button type="submit" className="rd4-cta-btn" disabled={busy}><span className="rd4-cta-shimmer" /><span>{child ? 'Save child' : 'Add child'}</span></button>
                    {child
                        ? <button type="button" className="rg-link" disabled={busy} onClick={() => void save(() => entriesApi.removeRider(child.id))}>Remove</button>
                        : <button type="button" className="rd4-back-btn" onClick={onDone}>Cancel</button>}
                </div>
            </form>
        </article>
    );
}

const FamilyRiders = () => {
    const { draft } = useDraft();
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
        <div className="rg-stack">
            <GuardianCard />
            <SavedRiders title="Riders from before" />
            {adults.map(r => <RiderCard key={r.id} rider={r} />)}
            {children.map(c => <ChildCard key={`${c.id}-${c.firstName}-${c.dob ?? ''}`} child={c} />)}
            {adding ? <ChildCard onDone={() => setAdding(false)} /> : (
                <div className="rg-actions">
                    <button type="button" className="rd4-back-btn" onClick={() => setAdding(true)}>+ Add a child</button>
                    <AddRider label="Add an adult rider" />
                </div>
            )}
        </div>
    );
};

export default FamilyRiders;
