/**
 * A military entry (started at /military/register) opened at /register: the rider can turn it
 * into a civilian one. That clears rank and service on its riders and the entry's military
 * claim, so it no longer waits for an admin and takes the normal price.
 */
import { entriesApi } from '../publicApi';
import { useDraft } from './DraftContext';
import { CIVILIAN, hasMilitaryDetails, headerChange, isMilitaryDraft } from './fields';
import { Card } from './ui';

export default function CivilianSwitch() {
    const { draft, military, save, busy } = useDraft();
    if (military || !draft || !isMilitaryDraft(draft)) return null;

    const toCivilian = () => save(async () => {
        for (const r of draft.riders.filter(hasMilitaryDetails)) await entriesApi.editRider(r.id, CIVILIAN);
        return entriesApi.saveHeader(headerChange(draft, { isMilitary: false }));
    });

    return (
        <Card label="Military entry">
            <p className="rg-text">
                This is a military entry, so the organisers check it before it is confirmed.
                Not serving? Register as a civilian instead: the rank and service details are removed and the normal price applies.
            </p>
            <button type="button" className="rg-link" onClick={() => void toCivilian()} disabled={busy}>Register as a civilian instead</button>
        </Card>
    );
}
