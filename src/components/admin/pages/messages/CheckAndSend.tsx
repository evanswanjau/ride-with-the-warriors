import { LuCircleCheck, LuEye, LuSend } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import type { MessagePreview, SendResult } from '../../../../adminTypes';
import { Button } from '../../ui/Button';
import Facts from '../../ui/Facts';
import { ErrorBanner } from '../../ui/Feedback';
import { personLink, type Group } from './audience';
import { people } from './messageText';

interface Props {
    group: Group;
    year: number | undefined;
    /** Brings a person's page back here. */
    state: unknown;
    /** Null until there is one for exactly what is on the page. */
    preview: MessagePreview | null;
    /** There was one, and something changed since. */
    stale: boolean;
    busy: boolean;
    error: string | null;
    onPreview: () => void;
    onSend: () => void;
    sent: SendResult | null;
}

const messages = (sms: number, emails: number) => [sms && `${sms.toLocaleString()} SMS`, emails && `${emails.toLocaleString()} ${emails === 1 ? 'email' : 'emails'}`].filter(Boolean).join(' and ');

/** Step 3: what people will read. The red button appears only after a preview, and still asks first. */
export default function CheckAndSend({ group, year, state, preview, stale, busy, error, onPreview, onSend, sent }: Props) {
    const failed = sent ? sent.smsStats.failed + sent.emailStats.failed : 0;
    return (
        <section className="ov-panel cm-step cm-check">
            <h2><i>3</i>Check and send</h2>
            {error && <ErrorBanner message={error} />}
            {sent && (
                <div className={failed ? 'cm-warn' : 'cm-sent'} role="status">
                    {!failed && <LuCircleCheck aria-hidden />}
                    <span>
                        {messages(sent.smsStats.success, sent.emailStats.success) || 'Nothing'} on the way.
                        {!!failed && ` ${failed.toLocaleString()} could not be sent. Press Send again: only those go out.`}
                    </span>
                </div>
            )}
            {!preview && <p className="cm-note">{stale ? 'Something changed since the preview. Preview it again before sending.' : 'See the message as people will get it. A preview sends nothing.'}</p>}
            {preview && (
                <>
                    <Facts facts={[
                        ['People', preview.recipientsCount.toLocaleString()],
                        ...(preview.smsCount ? [['SMS', preview.smsCount.toLocaleString()] as const] : []),
                        ...(preview.emailCount ? [['Emails', preview.emailCount.toLocaleString()] as const] : []),
                    ]} />
                    {!!preview.noNumberCount && <div className="cm-warn">{people(preview.noNumberCount)} {preview.noNumberCount === 1 ? 'has' : 'have'} no {group === 'raffle' ? 'ticket' : 'bib'} number, so that part stays empty.</div>}
                    {preview.sampleRecipients.length > 0 && <h3>{preview.recipientsCount > preview.sampleRecipients.length ? `The first ${preview.sampleRecipients.length}` : 'Everyone'}</h3>}
                    <ul className="cm-samples">
                        {preview.sampleRecipients.map(p => {
                            const to = personLink(group, p.id, year);
                            return (
                                <li key={p.id}>
                                    {to ? <Link to={to} state={state}>{p.name || 'No name'}</Link> : <b>{p.name}</b>}
                                    <small>{[p.phone, p.email].filter(c => c && c !== p.name).join(', ')}</small>
                                    <div>{p.subject && <strong>{p.subject}</strong>}{p.compiledMessage}</div>
                                </li>
                            );
                        })}
                    </ul>
                    {preview.recipientsCount === 0 && <p className="cm-note">Nobody would get this message. Choose other people in step 1.</p>}
                </>
            )}
            <div className="cm-acts">
                <Button kind={preview ? 'plain' : 'main'} disabled={busy} onClick={onPreview}><LuEye aria-hidden /> {busy ? 'Preparing…' : preview ? 'Preview again' : 'Preview'}</Button>
                {!!preview?.recipientsCount && <Button kind="danger" disabled={busy} onClick={onSend}><LuSend aria-hidden /> Send to {people(preview.recipientsCount)}</Button>}
            </div>
        </section>
    );
}
