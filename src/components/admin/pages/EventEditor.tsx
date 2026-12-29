import { useState, type FormEvent, type InputHTMLAttributes } from 'react';
import type { AdminEvent } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/Feedback';
import { ChoiceField, TextField } from '../ui/Field';
import { switchWords, type Sent } from './announcementWords';
import { ANNOUNCEMENT_YEAR, changesAtOnce, editsFrom, formMistakes, formValues, type EventFormValues } from './eventForm';

interface Props {
    event: AdminEvent;
    /** Which announcements have gone out. */
    sent: Sent;
    /** Asks for that again: it may have changed since the page opened. */
    onAskSent: () => void;
    /** Called with the saved event. The page then starts the form afresh (its `key`). */
    onSaved: (event: AdminEvent, message: string) => void;
    /** In a window: closes it. On the page itself there is nothing to close. */
    onClose?: () => void;
}

/** Dates, prices and limits of one year. Only the boxes that were changed are sent. */
export default function EventEditor({ event, sent, onAskSent, onSaved, onClose }: Props) {
    const [edits, setEdits] = useState<Partial<EventFormValues>>({});
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('The event could not be saved. Please try again.');

    const before = formValues(event);
    const values = { ...before, ...edits };
    const changes = editsFrom(before, values);
    const changed = Object.keys(changes).length > 0;
    const mistakes = formMistakes(values);
    const atOnce = changesAtOnce(event, values);
    const news = switchWords(event, values, sent);

    const edit = (key: keyof EventFormValues, value: string) => {
        if (event.year === ANNOUNCEMENT_YEAR && (key === 'announcements' || Object.keys(edits).length === 0)) onAskSent();
        setEdits(old => ({ ...old, [key]: value }));
    };
    const box = (key: keyof EventFormValues, label: string, input: InputHTMLAttributes<HTMLInputElement> = {}) => (
        <TextField label={label} value={values[key]} onChange={e => edit(key, e.target.value)} error={tried ? mistakes[key] : null} {...input} />
    );
    const time = { type: 'datetime-local' };
    // Text with a number pad: a number box hides a mistyped value and reads as empty, which means "no limit".
    const number = { inputMode: 'numeric' as const };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (!changed || Object.keys(mistakes).length > 0) return;
        save(async () => onSaved((await adminApi.events.update(event.year, changes)).event, `${event.year} saved.`), () => onClose?.());
    };

    return (
        <form className="ev-form" onSubmit={submit} noValidate>
            {box('name', 'Name')}
            {box('date', 'Ride day', { type: 'date' })}
            {box('location', 'Place')}
            {box('riderCap', 'Rider limit', { ...number, placeholder: 'No limit' })}
            {box('registrationOpensAt', 'Registration opens', time)}
            {box('registrationClosesAt', 'Registration closes', time)}
            {box('raffleOpensAt', 'Raffle opens', time)}
            {box('raffleClosesAt', 'Raffle closes', time)}
            {box('feedbackOpensAt', 'Feedback opens', time)}
            {box('feedbackClosesAt', 'Feedback closes', time)}
            {box('rafflePrice', 'Raffle ticket, KES', number)}
            {box('bikeHirePrice', 'Hire bike, KES', number)}
            {box('bikeStock', 'Hire bikes available', { ...number, placeholder: 'No limit' })}
            <ChoiceField label="Automatic reminders" value={values.reminders} options={[['on', 'On'], ['off', 'Off']]} onChange={reminders => setEdits(old => ({ ...old, reminders }))} />
            {event.year === ANNOUNCEMENT_YEAR && <ChoiceField label="Automatic announcements" value={values.announcements} options={[['on', 'On'], ['off', 'Off']]} onChange={v => edit('announcements', v)} />}
            {values.reminders !== before.reminders && <div className="cm-warn is-wide">{values.reminders === 'on' ? 'The site will remind people to pay, and remind riders of the ride a week before, the day before and that morning, by SMS and email.' : 'Nobody is reminded to pay, and riders get no message before the ride, until you turn this on again.'}</div>}
            {atOnce.length > 0 && <div className="cm-warn is-wide">Saving these times will {atOnce.join(' and ')} on the website straight away.</div>}
            {/* Always there, so that a new text is read out. */}
            <div className="is-wide" role="status">{news && <div className="cm-warn">{news}</div>}</div>
            {error && <ErrorBanner message={error} />}
            <div className="ui-win-end">
                {onClose ? <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    : changed && <Button kind="quiet" disabled={busy} onClick={() => { setEdits({}); setTried(false); }}>Undo changes</Button>}
                <Button kind="main" type="submit" disabled={busy || !changed}>{busy ? 'Saving…' : `Save ${event.year}`}</Button>
            </div>
        </form>
    );
}
