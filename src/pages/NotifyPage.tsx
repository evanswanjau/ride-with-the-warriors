/** Pre-register: leave a name and email to hear when registration opens. */
import { useState, type FormEvent } from 'react';
import { notifyYear } from '../config/cta';
import { shortName } from '../config/edition';
import { PAGES27 } from '../data/highlights';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { useEdition } from '../hooks/useEdition';
import { Card, Em, ErrorNote, Headline, TagButton, TagLink, TextField } from '../kit';
import { publicApi } from '../publicApi';
import { getErrorMessage } from '../utils/registration';
import PageHero from './page27/PageHero';

const NotifyPage = () => {
    const [firstName, setFirstName] = useState('');
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState<'idle' | 'submitting' | 'done'>('idle');
    const [error, setError] = useState('');
    // The ride this sign-up is for: the current one until its registration closes, then the next.
    const year = notifyYear(useCurrentEvent());
    const edition = useEdition();
    const opensLabel = year === edition.year && edition.registration === 'upcoming' ? edition.opensLabel : null;

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!email.trim()) return;
        setStatus('submitting');
        setError('');
        try {
            await publicApi.notify({ email: email.trim(), firstName: firstName.trim() || undefined });
            setStatus('done');
        } catch (err) {
            setError(getErrorMessage(err, 'Something went wrong. Please try again.'));
            setStatus('idle');
        }
    };

    return (
        <PageHero
            photo={PAGES27.smiles}
            position="100% 40%"
            eyebrow="Be first to know"
            title={<>Pre-register{year && <> for <Em>{shortName(year)}</Em></>}</>}
            lead={opensLabel ? `Registration opens on ${opensLabel}. We'll let you know.` : "We'll let you know when registration opens."}
            aside={(
                <Card edge>
                    {status === 'done' ? (
                        <div className="h27-stack" role="status">
                            <Headline size="card">You're on the list!</Headline>
                            <p>{opensLabel ? `We'll tell you when registration opens on ${opensLabel}.` : "We'll tell you as soon as registration opens."}</p>
                            <TagLink to="/circuits" full>See the routes</TagLink>
                        </div>
                    ) : (
                        <form onSubmit={submit}>
                            <TextField label="First name" autoComplete="given-name" placeholder="e.g. James" value={firstName} onChange={setFirstName} />
                            <TextField label="Email" type="email" required autoComplete="email" placeholder="e.g. james@example.com" value={email} onChange={setEmail} />
                            <ErrorNote message={error} />
                            <TagButton type="submit" full waiting={status === 'submitting'}>{status === 'submitting' ? 'Saving' : `Notify Me${year ? ` for ${year}` : ''}`}</TagButton>
                        </form>
                    )}
                </Card>
            )}
        />
    );
};

export default NotifyPage;
