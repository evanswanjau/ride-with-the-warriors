import { useRef } from 'react';
import { LuDownload, LuUpload } from 'react-icons/lu';
import type { ReachNumbers } from '../../../../adminTypes';
import { adminApi } from '../../api/adminApi';
import { saveFile } from '../../api/download';
import { useLoad } from '../../hooks/useLoad';
import type { useUrlFilters } from '../../hooks/useUrlFilters';
import { Button } from '../../ui/Button';
import { ErrorBanner } from '../../ui/Feedback';
import { ChoiceField, TextAreaField } from '../../ui/Field';
import Tabs from '../../ui/Tabs';
import { CSV_TEMPLATE, parseCsvRecipients } from '../csvRecipients';
import { CLEARED, listQuery } from '../registrationFilters';
import RegistrationTools from '../RegistrationTools';
import RiderTabs from '../RiderTabs';
import { GROUPS, groupOf, listLink, personLink, type PeopleFile } from './audience';
import { CONTACT, leftOutWords, people } from './messageText';
import type { Draft } from './useDraft';
import Link from '../../ui/Link';

type Url = ReturnType<typeof useUrlFilters>;

interface Props {
    url: Url;
    /** The page's address, for links to the same people. */
    search: string;
    /** Brings those pages back here. */
    state: unknown;
    year: number | undefined;
    draft: Draft;
    change: (patch: Partial<Draft>) => void;
    file: PeopleFile | null;
    onFile: (file: PeopleFile) => void;
    mistake: string | null;
    /** How many it reaches; null while they are counted or when nobody is typed in yet. */
    reach: ReachNumbers | null;
    counting: boolean;
    reachError: string | null;
    onRetry: () => void;
}

/** Step 1: who gets the message, and how many they are. */
export default function Recipients({ url, search, state, year, draft, change, file, onFile, mistake, reach, counting, reachError, onRetry }: Props) {
    const group = groupOf(url);
    const link = listLink(group, search);

    return (
        <section className="ov-panel cm-step">
            <h2><i>1</i>Who gets it</h2>
            <ChoiceField label="Send to" value={group} options={GROUPS} onChange={g => url.set({ ...CLEARED, status: '', late: '', group: g })} />
            {group === 'riders' && <RiderChoice url={url} year={year} />}
            {(group === 'raffle' || group === 'donors') && (
                <Tabs label="Status" value={url.get('status')} onPick={v => url.set({ status: v })} tabs={[{ value: '', label: 'All' }, { value: 'PAID', label: 'Paid' }, { value: 'UNPAID', label: 'Not paid' }]} />
            )}
            {group === 'notify' && <p className="cm-note">People who left their email on the website to hear when registration opens. They gave no phone number, so choose email in step 2.</p>}
            {group === 'opening' && <p className="cm-note">Every email and phone number we have, once each, without admins and people who unsubscribed.{draft.mode === 'both' && ' Someone with both counts as two people below.'}</p>}
            {group === 'typed' && (
                <div className="cm-pair">
                    {draft.mode !== 'email' && <TextAreaField label="Phone numbers" rows={3} inputMode="tel" value={draft.phones} onChange={e => change({ phones: e.target.value })} placeholder="0722 000 000, 0733 000 000" error={mistake} />}
                    {draft.mode !== 'sms' && <TextAreaField label="Emails" rows={3} inputMode="email" value={draft.emails} onChange={e => change({ emails: e.target.value })} placeholder="jane@example.com, john@example.com" error={draft.mode === 'email' ? mistake : null} />}
                    <p className="cm-note">Put a comma or a new line between them. {draft.mode === 'sms' ? 'For emails, choose email in step 2.' : draft.mode === 'email' ? 'For phone numbers, choose SMS in step 2.' : ''}</p>
                </div>
            )}
            {group === 'file' && <FileChoice file={file} onFile={onFile} mistake={mistake} />}

            {reachError && <ErrorBanner message={reachError} onAction={onRetry} />}
            <div className={`cm-reach${counting ? ' is-loading' : ''}`}>
                <p aria-live="polite">
                    {reach ? <><b>{people(reach.recipientsCount)}</b> {reach.recipientsCount === 1 ? 'gets' : 'get'} this message{year && group !== 'opening' && group !== 'typed' && group !== 'file' ? ` (${year})` : ''}</> : counting ? 'Counting…' : reachError ? '' : 'Nobody chosen yet'}
                </p>
                {link && <Link action className="ad-link" to={link.to} state={state}>{link.label}</Link>}
                {reach && !!reach.optedOutCount && <small>{leftOutWords(reach.optedOutCount, draft.mode)}</small>}
                {reach && !!reach.repeatedCount && <small>{reach.repeatedCount.toLocaleString()} more {reach.repeatedCount === 1 ? 'shares' : 'share'} a {CONTACT[draft.mode]} with someone in the list. The same message goes there once.</small>}
                {reach && !!reach.unreachableCount && (
                    <small>
                        {reach.unreachableCount.toLocaleString()} left out, with no {CONTACT[draft.mode]} that works:{' '}
                        {reach.unreachable.map((p, i) => {
                            const to = personLink(group, p.id, year);
                            return <span key={p.id}>{i > 0 && ', '}{to ? <Link to={to} state={state}>{p.name || 'No name'}</Link> : p.name || 'No name'}</span>;
                        })}
                        {reach.unreachableCount > reach.unreachable.length && ` and ${(reach.unreachableCount - reach.unreachable.length).toLocaleString()} more`}
                    </small>
                )}
            </div>
        </section>
    );
}

/** The tabs and filters of Registrations, so a list built there opens here as it was. */
function RiderChoice({ url, year }: { url: Url; year: number | undefined }) {
    const filters = listQuery(url, year);
    const key = JSON.stringify(filters);
    const list = useLoad(() => adminApi.registrations.counts(filters), key, 'Failed to count the riders');
    const options = useLoad(() => adminApi.registrations.options(filters), key, 'Failed to count the filters');
    const cancelled = !url.get('status') && !url.get('late') && !!list.data?.counts?.CANCELLED;
    return (
        <div>
            {list.error && <ErrorBanner message={list.error} onAction={list.reload} />}
            <RiderTabs url={url} list={list.data} withoutCancelled />
            <RegistrationTools url={url} counts={options.data?.options ?? null} />
            {cancelled && <p className="cm-note">Cancelled riders are left out. To write to them, choose Cancelled.</p>}
        </div>
    );
}

function FileChoice({ file, onFile, mistake }: { file: PeopleFile | null; onFile: (file: PeopleFile) => void; mistake: string | null }) {
    const input = useRef<HTMLInputElement>(null);
    const read = async (chosen: File | undefined) => {
        if (!chosen) return;
        const { recipients, errors } = parseCsvRecipients(await chosen.text());
        onFile({ name: chosen.name, people: recipients, errors: recipients.length || errors.length ? errors : ['No rows found in the file.'] });
    };
    return (
        <div className="cm-file">
            <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={e => { read(e.target.files?.[0]); e.target.value = ''; }} />
            <div className="rg-head-acts">
                <Button onClick={() => input.current?.click()}><LuUpload aria-hidden /> {file ? 'Choose another file' : 'Choose a CSV file'}</Button>
                <Button kind="quiet" onClick={() => saveFile(new Blob([CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' }), 'communications-recipients-template.csv')}><LuDownload aria-hidden /> Example file</Button>
            </div>
            {file && <p><b>{file.name}</b>, {file.people.length.toLocaleString()} {file.people.length === 1 ? 'row' : 'rows'}{file.people.length > 0 && `: ${file.people.slice(0, 3).map(p => p.firstName).join(', ')}${file.people.length > 3 ? '…' : ''}`}</p>}
            <p className="cm-note">Columns: firstName and email. lastName and phone can be added.</p>
            {mistake && <p className="cm-mistake" role="alert">{mistake}</p>}
            {!!file?.errors.length && (
                <div className="cm-warn">
                    {file.errors.slice(0, 5).map((e, i) => <div key={i}>{e}</div>)}
                    {file.errors.length > 5 && <div>and {file.errors.length - 5} more</div>}
                </div>
            )}
        </div>
    );
}
