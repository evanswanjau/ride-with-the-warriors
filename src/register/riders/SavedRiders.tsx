import { entriesApi, type SavedRider } from '../../publicApi';
import { useDraft } from '../DraftContext';
import { fullName } from '../fields';
import { Card } from '../ui';

/**
 * "My riders": tick a saved rider to put them on the entry (their saved details come with
 * them), untick to take them off. `single` swaps the one rider of an individual entry: the new
 * rider is added first, so a refused add leaves the entry with its rider.
 */
export function SavedRiders({ riders, single, title = 'Who is riding?' }: { riders: SavedRider[] | null; single?: boolean; title?: string }) {
    const { draft, save, busy } = useDraft();
    if (!riders?.length) return null;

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
            <p className="r27-title">{title}</p>
            <p className="r27-text">{single ? 'Choose a saved rider.' : 'Tick your saved riders.'} Their details come with them.</p>
            <ul className="r27-list">
                {riders.map(p => (
                    <li key={p.id}>
                        <label className="k-check">
                            <input type={single ? 'radio' : 'checkbox'} name="saved-rider" checked={!!onEntry(p)} disabled={busy} onChange={() => void toggle(p)} />
                            <span>{fullName(p)}{p.isOwnAccount ? ' (you)' : ''}</span>
                        </label>
                    </li>
                ))}
            </ul>
        </Card>
    );
}
