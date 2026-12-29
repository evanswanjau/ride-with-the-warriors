import { useRef } from 'react';
import { LuPlus } from 'react-icons/lu';
import { ChoiceField, TextAreaField, TextField } from '../../ui/Field';
import { hasStopLink, type Group } from './audience';
import { smsLength } from './messageText';
import type { Draft } from './useDraft';

const MODES = [['sms', 'SMS'], ['email', 'Email'], ['both', 'Both']] as const;
/** What can stand in the text for each group; a list that was typed in has no names. */
const NAMES: Record<Group, readonly (readonly [string, string])[]> = {
    riders: [['{firstName}', 'First name'], ['{lastName}', 'Last name'], ['{bibNumber}', 'Bib number']],
    raffle: [['{firstName}', 'First name'], ['{lastName}', 'Last name'], ['{bibNumber}', 'Ticket number']],
    donors: [['{firstName}', 'First name'], ['{lastName}', 'Last name']],
    notify: [['{firstName}', 'First name']],
    opening: [['{firstName}', 'First name']],
    file: [['{firstName}', 'First name'], ['{lastName}', 'Last name']],
    typed: [],
};

interface Props {
    group: Group;
    draft: Draft;
    change: (patch: Partial<Draft>) => void;
    mistakes: { subject: string | null; message: string | null };
}

/** Step 2: by SMS, email or both, and the words. */
export default function Compose({ group, draft, change, mistakes }: Props) {
    const box = useRef<HTMLDivElement>(null);
    const sms = smsLength(draft.message);

    const insert = (name: string) => {
        const area = box.current!.querySelector('textarea')!;
        const { selectionStart: from, selectionEnd: to } = area;
        change({ message: draft.message.slice(0, from) + name + draft.message.slice(to) });
        // After the new text is on the page, carry on typing behind the name.
        requestAnimationFrame(() => { area.focus(); area.setSelectionRange(from + name.length, from + name.length); });
    };

    return (
        <section className="ov-panel cm-step">
            <h2><i>2</i>Message</h2>
            <ChoiceField label="Send it by" value={draft.mode} options={MODES} onChange={mode => change({ mode: mode as Draft['mode'] })} />
            {draft.mode !== 'sms' && <TextField label="Subject of the email" value={draft.subject} onChange={e => change({ subject: e.target.value })} maxLength={200} error={mistakes.subject} />}
            <div ref={box}>
                <TextAreaField label="Message" rows={9} value={draft.message} onChange={e => change({ message: e.target.value })} error={mistakes.message}
                    placeholder={group === 'typed' ? 'Hello,' : 'Hi {firstName},'} />
            </div>
            {NAMES[group].length > 0 && (
                <div className="cm-names" role="group" aria-label="Put in each person’s own">
                    <span>Put in each person’s own</span>
                    {NAMES[group].map(([name, label]) => <button key={name} type="button" onClick={() => insert(name)}><LuPlus aria-hidden />{label}</button>)}
                </div>
            )}
            {draft.mode !== 'email' && draft.message.trim() && (
                <p className="cm-note">About {sms.length.toLocaleString()} characters, {sms.parts} SMS for each person.{sms.plain ? '' : ' An emoji or a special sign (such as a curly quote) makes an SMS hold 70 characters, not 160.'}{hasStopLink(group) && ' A stop link is added when it is sent, so it can take one SMS more.'}</p>
            )}
            {draft.mode !== 'sms' && <p className="cm-note">Links that start with https:// can be clicked in the email.{hasStopLink(group) && ' An unsubscribe link is added when it is sent.'}</p>}
        </section>
    );
}
