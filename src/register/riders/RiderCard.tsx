import { useState } from 'react';
import { Chip, TagButton } from '../../kit';
import { entriesApi, type DraftRider } from '../../publicApi';
import { useDraft } from '../DraftContext';
import { formOf, fullName, type RiderForm } from '../fields';
import { LinkButton, MissingList } from '../ui';
import { RiderFormPanel } from './RiderForm';

/** Category and age as the server worked them out; never typed in. */
export function CategoryChip({ rider }: { rider: DraftRider }) {
    if (!rider.category && rider.ageOnRideDay === null) return null;
    return (
        <Chip>
            {rider.category ?? 'Category'}{rider.ageOnRideDay !== null ? ` · ${rider.ageOnRideDay} on ride day` : ''}
        </Chip>
    );
}

/** A rider on the entry: what the server still needs from them, edit, remove. */
export function RiderCard({ rider, canRemove = true }: { rider: DraftRider; canRemove?: boolean }) {
    const { draft, military, save, busy } = useDraft();
    const missing = (draft?.missing ?? []).filter(m => m.riderId === rider.id);
    const [editing, setEditing] = useState(missing.some(m => m.code === 'MISSING_FIELD'));
    const name = fullName(rider);

    return (
        <article className="k-card r27-card" aria-label={name}>
            <div className="r27-row">
                <div className="r27-row__main">
                    <p className="r27-name">{name}{rider.isCaptain ? ' (captain)' : ''}</p>
                    <CategoryChip rider={rider} />
                </div>
                <div className="r27-actions">
                    {!editing && <LinkButton onClick={() => setEditing(true)} label={`Edit ${name}`}>Edit</LinkButton>}
                    {canRemove && (
                        <LinkButton disabled={busy} label={`Remove ${name}`}
                            onClick={() => void save(() => entriesApi.removeRider(rider.id))}>Remove</LinkButton>
                    )}
                </div>
            </div>
            <MissingList missing={missing} title={`${rider.firstName} still needs`} />
            {editing && (
                <RiderFormPanel
                    initial={formOf(rider)}
                    military={military}
                    editing
                    saveLabel="Save details"
                    busy={busy}
                    onCancel={() => setEditing(false)}
                    onSave={async fields => {
                        const ok = await save(() => entriesApi.editRider(rider.id, fields)) !== null;
                        if (ok) setEditing(false);
                        return ok;
                    }}
                />
            )}
        </article>
    );
}

/** "Add a rider": a form that adds a new rider (saved to My riders too). `initial`: what is already known. */
export function AddRider({ label = 'Add a rider', startOpen = false, initial }: { label?: string; startOpen?: boolean; initial?: RiderForm }) {
    const { military, save, busy } = useDraft();
    const [open, setOpen] = useState(startOpen);
    if (!open) return <TagButton variant="outline" onClick={() => setOpen(true)}>+ {label}</TagButton>;
    return (
        <section className="k-card r27-card" aria-label={label}>
            <p className="r27-title">{label}</p>
            <RiderFormPanel
                initial={initial}
                military={military}
                saveLabel="Add rider"
                busy={busy}
                onCancel={() => setOpen(false)}
                onSave={async fields => {
                    const ok = await save(() => entriesApi.addRider(fields)) !== null;
                    if (ok) setOpen(false);
                    return ok;
                }}
            />
        </section>
    );
}
