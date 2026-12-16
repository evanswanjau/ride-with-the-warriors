import { entriesApi, type Draft } from '../publicApi';
import { headerChange } from './fields';
import { Card } from './ui';

const CHOICES = [
    ['CAPTAIN', 'I pay for everyone'],
    ['EACH', 'Each rider pays for themselves'],
] as const;

/** Team entries: the captain pays for the whole team, or each rider pays their own share. */
export function PayModeChoice({ draft, busy, onChange }: { draft: Draft; busy: boolean; onChange: (call: () => ReturnType<typeof entriesApi.saveHeader>) => void }) {
    const mode = draft.payMode ?? 'CAPTAIN';
    return (
        <Card label="Who pays?">
            <fieldset className="rg-stack" style={{ border: 0, padding: 0, margin: 0 }}>
                <legend className="sr-only">Who pays?</legend>
                {CHOICES.map(([value, label]) => (
                    <label key={value} className="rg-check">
                        <input type="radio" name="payMode" checked={mode === value} disabled={busy}
                            onChange={() => onChange(() => entriesApi.saveHeader(headerChange(draft, { payMode: value })))} />
                        <span>{label}</span>
                    </label>
                ))}
            </fieldset>
            {mode === 'EACH' && (
                <p className="rg-text">
                    We share the total between the riders and send each one their own payment link. A rider gets their bib once they have paid.
                    After the links are sent the team can no longer be changed. You can pay for anyone from your account.
                </p>
            )}
        </Card>
    );
}
