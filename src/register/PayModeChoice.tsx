import { entriesApi, type Draft } from '../publicApi';
import { headerChange } from './fields';
import { Choice } from './ui';

const CHOICES = [
    ['CAPTAIN', 'I pay for everyone', 'One M-Pesa payment for the team.'],
    ['EACH', 'Each rider pays for themselves', 'We split the total and send each rider a payment link.'],
] as const;

/** Team entries: the captain pays for the whole team, or each rider pays their own share. */
export function PayModeChoice({ draft, busy, onChange }: { draft: Draft; busy: boolean; onChange: (call: () => ReturnType<typeof entriesApi.saveHeader>) => void }) {
    const mode = draft.payMode ?? 'CAPTAIN';
    return (
        <section aria-label="Who pays?" className="r27-stack">
            <fieldset className="r27-opts r27-opts--two">
                <legend className="k-eye">Who pays?</legend>
                {CHOICES.map(([value, label, text]) => (
                    <Choice key={value} name="payMode" title={label} checked={mode === value} disabled={busy}
                        onChange={() => onChange(() => entriesApi.saveHeader(headerChange(draft, { payMode: value })))}>
                        {text}
                    </Choice>
                ))}
            </fieldset>
            {mode === 'EACH' && (
                <p className="r27-text">
                    A rider gets their bib once they have paid. After the links are sent the team can no longer be changed.
                    You can pay for anyone from your account.
                </p>
            )}
        </section>
    );
}
