/**
 * Feedback: how you took part, a rating, and two open questions. The header names the current
 * event; before its ride it asks about past rides (the server files it under the last one).
 */
import { useEffect, useId, useRef, useState } from 'react';
import { AiFillStar, AiOutlineStar } from 'react-icons/ai';
import { PAST27 } from '../data/highlights';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { Card, CheckRow, Em, ErrorNote, Eyebrow, Headline, OptionCard, Section, TagButton, TagLink, TextField } from '../kit';
import { publicApi } from '../publicApi';
import PageHero from './page27/PageHero';
import './page27/past27.css';

type Role = 'CYCLIST' | 'ATTENDEE' | 'SPONSOR' | 'ORGANISER';

const ROLES: { value: Role; label: string; description: string }[] = [
    { value: 'CYCLIST', label: 'Cyclist', description: 'I rode one of the circuits' },
    { value: 'ATTENDEE', label: 'Attendee', description: 'I came to cheer and enjoy the day' },
    { value: 'SPONSOR', label: 'Sponsor', description: 'I partnered with the event' },
    { value: 'ORGANISER', label: 'Organiser', description: 'I helped run the event' },
];

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Outstanding'];
const NAME_MAX = 100;

const TextArea = ({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) => {
    const id = useId();
    return (
        <div className="k-field">
            <label htmlFor={id}>{label}</label>
            <textarea id={id} className="k-input" maxLength={2000} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        </div>
    );
};

const FeedbackPage = () => {
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [notifyNext, setNotifyNext] = useState(false);
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<Role | null>(null);
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [highlights, setHighlights] = useState('');
    const [improvements, setImprovements] = useState('');
    const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
    const [errorMsg, setErrorMsg] = useState('');
    const [notifyRegistered, setNotifyRegistered] = useState(false);
    // Once the current ride is over the feedback is about it; before, about the rides before it.
    const { event, registration } = useCurrentEvent();
    const rideOver = registration === 'finished';
    const pastYear = event ? (rideOver ? event.year : event.year - 1) : null;
    const nextYear = pastYear === null ? null : pastYear + 1;
    const rideName = event ? `Ride With The Warriors ${event.year}` : 'Ride With The Warriors';
    const forNext = nextYear ? ` for ${nextYear}` : '';

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!role) {
            setErrorMsg('Please tell us how you took part in the event.');
            setStatus('error');
            return;
        }
        if (!rating) {
            setErrorMsg('Please rate your overall experience.');
            setStatus('error');
            return;
        }
        if (notifyNext && !email.trim()) {
            setErrorMsg(`Please enter your email to be notified${forNext}.`);
            setStatus('error');
            return;
        }
        setStatus('submitting');
        setErrorMsg('');
        try {
            const data = await publicApi.feedback({
                role,
                rating,
                firstName: firstName.trim() || undefined,
                lastName: lastName.trim() || undefined,
                highlights: highlights.trim() || undefined,
                improvements: improvements.trim() || undefined,
                notifyEmail: notifyNext ? email.trim() : undefined,
            });
            setNotifyRegistered(Boolean(data.notifyRegistered));
            setStatus('done');
        } catch (err) {
            setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
            setStatus('error');
        }
    };

    // The thank-you is much shorter than the form: bring it into view.
    const done = useRef<HTMLDivElement>(null);
    useEffect(() => {
        if (status === 'done') done.current?.scrollIntoView({ block: 'center' });
    }, [status]);

    const displayedRating = hoverRating || rating;

    return (
        <>
            <PageHero
                photo={PAST27.feedback}
                position="50% 0%"
                eyebrow={rideName}
                title={rideOver ? <>How was <Em>your ride?</Em></> : <>Help us plan <Em>{event?.year ?? 'the next ride'}</Em></>}
                lead={rideOver ? 'Tell us what worked and what to fix. It takes less than a minute.' : 'Rode with us before? Tell us what to fix. It takes less than a minute.'}
            />
            <div className="k-root h27-page">
                <Section label="Feedback form">
                    <div className="k-wrap p27-contact">
                        <div className="h27-stack">
                            <Headline size="section">We read every answer</Headline>
                            <p>Riders, supporters, sponsors and organisers are all welcome.</p>
                            <ul className="p27-ways">
                                <li><Eyebrow>Complaints</Eyebrow><a href="mailto:info@airbornefraternity.org">info@airbornefraternity.org</a></li>
                            </ul>
                        </div>

                        <Card edge>
                            {status === 'done' ? (
                                <div ref={done} className="h27-stack" role="status">
                                    <Headline size="card">Thank you</Headline>
                                    <p>
                                        Your feedback has been received. It goes to the team planning the {nextYear ?? 'next'} ride.
                                        {notifyRegistered && <> We'll also email you when registration opens{forNext}.</>}
                                    </p>
                                    <div className="p27-go p27-go--row">
                                        {!notifyRegistered && <TagLink to="/register/notify">Notify me{forNext}</TagLink>}
                                        <TagLink to="/" variant="outline">Back to home</TagLink>
                                    </div>
                                </div>
                            ) : (
                                <form onSubmit={handleSubmit} className="p27-form">
                                    <Headline size="card">Your feedback</Headline>
                                    <div className="p27-pair">
                                        <TextField label="First name (optional)" autoComplete="given-name" value={firstName} onChange={(v) => setFirstName(v.slice(0, NAME_MAX))} />
                                        <TextField label="Last name (optional)" autoComplete="family-name" value={lastName} onChange={(v) => setLastName(v.slice(0, NAME_MAX))} />
                                    </div>

                                    <fieldset className="p27-set">
                                        <legend>I took part as a<span aria-hidden="true"> *</span></legend>
                                        <div className="p27-roles">
                                            {ROLES.map((r) => (
                                                <OptionCard key={r.value} name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} title={r.label}>{r.description}</OptionCard>
                                            ))}
                                        </div>
                                    </fieldset>

                                    <fieldset className="p27-set">
                                        <legend>Rate the day<span aria-hidden="true"> *</span></legend>
                                        <div className="p27-stars">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <button
                                                    key={star}
                                                    type="button"
                                                    aria-pressed={star === rating}
                                                    aria-label={`${star} star${star > 1 ? 's' : ''} — ${RATING_LABELS[star]}`}
                                                    onClick={() => setRating(star)}
                                                    onMouseEnter={() => setHoverRating(star)}
                                                    onMouseLeave={() => setHoverRating(0)}
                                                >
                                                    {star <= displayedRating ? <AiFillStar size={36} /> : <AiOutlineStar size={36} />}
                                                </button>
                                            ))}
                                            {displayedRating > 0 && <strong>{RATING_LABELS[displayedRating]}</strong>}
                                        </div>
                                    </fieldset>

                                    <TextArea label="What did we get right?" value={highlights} onChange={setHighlights} placeholder="Moments, people or details" />
                                    <TextArea label={`What should we improve${forNext}?`} value={improvements} onChange={setImprovements} placeholder="Be honest, it helps us most" />

                                    <CheckRow checked={notifyNext} onChange={setNotifyNext}>Email me when registration opens{forNext}</CheckRow>
                                    {notifyNext && <TextField label="Email" type="email" required autoComplete="email" value={email} onChange={setEmail} />}

                                    <ErrorNote message={status === 'error' ? errorMsg : ''} />
                                    <div><TagButton type="submit" waiting={status === 'submitting'}>{status === 'submitting' ? 'Sending' : 'Submit feedback'}</TagButton></div>
                                </form>
                            )}
                        </Card>
                    </div>
                </Section>
            </div>
        </>
    );
};

export default FeedbackPage;
