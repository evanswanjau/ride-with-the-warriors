import { useState } from 'react';
import { entriesApi, type DraftRider } from '../../publicApi';
import { useDraft } from '../DraftContext';
import { formOf, fullName } from '../fields';
import { MissingList } from '../ui';
import { RiderFormPanel } from './RiderForm';

/** Category and age as the server worked them out; never typed in. */
export function CategoryChip({ rider }: { rider: DraftRider }) {
    if (!rider.category && rider.ageOnRideDay === null) return null;
    return (
        <span className="rg-chip">
            {rider.category ?? 'Category'}{rider.ageOnRideDay !== null ? ` · ${rider.ageOnRideDay} on ride day` : ''}
        </span>
    );
}

/** A rider on the entry: what the server still needs from them, edit, remove. */
export function RiderCard({ rider, canRemove = true }: { rider: DraftRider; canRemove?: boolean }) {
    const { draft, military, save, busy } = useDraft();
    const missing = (draft?.missing ?? []).filter(m => m.riderId === rider.id);
    const [editing, setEditing] = useState(missing.some(m => m.code === 'MISSING_FIELD'));
    const name = fullName(rider);

    return (
        <article className="rd4-card rg-card" aria-label={name}>
            <div className="rg-row">
                <div className="rg-row-main">
                    <p className="rg-text rg-strong">{name}{rider.isCaptain ? ' (captain)' : ''}</p>
                    <CategoryChip rider={rider} />
                </div>
                <div className="rg-actions">
                    {!editing && <button type="button" className="rg-link" onClick={() => setEditing(true)} aria-label={`Edit ${name}`}>Edit</button>}
                    {canRemove && (
                        <button type="button" className="rg-link" disabled={busy} aria-label={`Remove ${name}`}
                            onClick={() => void save(() => entriesApi.removeRider(rider.id))}>Remove</button>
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
                    onSave={async fields => { if (await save(() => entriesApi.editRider(rider.id, fields))) setEditing(false); }}
                />
            )}
        </article>
    );
}

/** "Add a rider": an empty form that adds a new rider (saved to My riders too). */
export function AddRider({ label = 'Add a rider' }: { label?: string }) {
    const { military, save, busy } = useDraft();
    const [open, setOpen] = useState(false);
    if (!open) return <button type="button" className="rd4-back-btn" onClick={() => setOpen(true)}>+ {label}</button>;
    return (
        <section className="rd4-card rg-card" aria-label={label}>
            <p className="rg-card-title">{label}</p>
            <RiderFormPanel
                military={military}
                saveLabel="Add rider"
                busy={busy}
                onCancel={() => setOpen(false)}
                onSave={async fields => { if (await save(() => entriesApi.addRider(fields))) setOpen(false); }}
            />
        </section>
    );
}
