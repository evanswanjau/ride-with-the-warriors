import { useEffect, useState } from 'react';
import { entriesApi, meApi, type SavedRider } from '../../publicApi';
import { useDraft } from '../DraftContext';
import { fullName } from '../fields';
import { Card } from '../ui';

/**
 * "My riders": tick a saved rider to put them on the entry (their saved details come with
 * them), untick to take them off. `single` swaps the one rider of an individual entry: the new
 * rider is added first, so a refused add leaves the entry with its rider.
 */
export function SavedRiders({ single, title = 'Who is riding?', only }: {
    single?: boolean; title?: string; only?: (r: SavedRider) => boolean;
}) {
    const { draft, save, busy } = useDraft();
    const [riders, setRiders] = useState<SavedRider[] | null>(null);

    useEffect(() => {
        let live = true;
        meApi.savedRiders().then(r => { if (live) setRiders(r.riders); }).catch(() => { if (live) setRiders([]); });
        return () => { live = false; };
    }, []);

    const shown = (riders ?? []).filter(r => !r.archived && (!only || only(r)))
        .sort((a, b) => Number(b.isOwnAccount) - Number(a.isOwnAccount));
    if (shown.length === 0) return null;

    const onEntry = (p: SavedRider) => draft?.riders.find(r => r.riderProfileId === p.id);

    const toggle = (p: SavedRider) => save(async () => {
        const row = onEntry(p);
        if (row) return entriesApi.removeRider(row.id);
        const current = single ? draft?.riders[0] : undefined;
        const added = await entriesApi.addSavedRider(p.id);
        return current ? entriesApi.removeRider(current.id) : added;
    });

    return (
        <Card label={title}>
            <p className="rg-card-title">{title}</p>
            <p className="rg-text">Tick your saved riders. Their details come with them; you can change them below.</p>
            <ul className="rg-stack" style={{ gap: 0 }}>
                {shown.map(p => (
                    <li key={p.id} className="rg-row">
                        <label className="rg-check">
                            <input type={single ? 'radio' : 'checkbox'} name="saved-rider" checked={!!onEntry(p)} disabled={busy} onChange={() => void toggle(p)} />
                            <span>{fullName(p)}{p.isOwnAccount ? ' (you)' : ''}</span>
                        </label>
                    </li>
                ))}
            </ul>
        </Card>
    );
}
