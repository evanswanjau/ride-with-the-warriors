/** The 2027 Contact page: phone, WhatsApp and email beside the message form, then the map. */
import { useId, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PAGES27 } from '../data/highlights';
import { Card, Em, ErrorNote, Eyebrow, Headline, Section, TagButton, TextField } from '../kit';
import { publicApi } from '../publicApi';
import PageHero from './page27/PageHero';

/** Links such as /contact?subject=partner fill in the subject. */
const SUBJECTS: Record<string, string> = { partner: 'Becoming a partner', access: 'Riding with a disability' };
const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' };

const ContactUs = () => {
    const [params] = useSearchParams();
    const messageId = useId();
    const [form, setForm] = useState({ ...EMPTY, subject: SUBJECTS[params.get('subject') ?? ''] ?? '' });
    const [status, setStatus] = useState<'idle' | 'submitting' | 'success'>('idle');
    const [error, setError] = useState('');
    const set = (key: keyof typeof EMPTY) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

    const submit = async (ev: FormEvent) => {
        ev.preventDefault();
        setStatus('submitting');
        setError('');
        try {
            await publicApi.enquiry(form);
            setForm(EMPTY);
            setStatus('success');
        } catch (err) {
            console.error('Contact form error:', err);
            setError(err instanceof Error ? err.message : 'Your message was not sent. Please try again.');
            setStatus('idle');
        }
    };

    return (
        <>
            <PageHero
                photo={PAGES27.medal}
                position="50% 25%"
                eyebrow="Contact"
                title={<>Talk to <Em>us</Em></>}
                lead="Questions about riding, paying or becoming a partner."
                tape={['Mon to Fri, 8 am to 5 pm', 'Sat, 9 am to 1 pm']}
            />
            <div className="k-root h27-page">
                <Section label="Contact details and form">
                    <div className="k-wrap p27-contact">
                        <div className="h27-stack">
                            <Headline size="section">Call or write</Headline>
                            <ul className="p27-ways">
                                <li><Eyebrow>Phone</Eyebrow><a className="p27-tel" href="tel:0703752118">0703 752 118</a></li>
                                <li><Eyebrow>WhatsApp</Eyebrow><a href="https://wa.me/254703752118" target="_blank" rel="noopener noreferrer">Chat with us</a></li>
                                <li><Eyebrow>Help with your entry</Eyebrow><a href="mailto:ridesupport@airbornefraternity.org">ridesupport@airbornefraternity.org</a></li>
                                <li><Eyebrow>Complaints</Eyebrow><a href="mailto:info@airbornefraternity.org">info@airbornefraternity.org</a></li>
                            </ul>
                            <p><strong>Emergency on ride day?</strong> Call <a className="k-nowrap" href="tel:0703752118"><strong>0703 752 118</strong></a>.</p>
                        </div>

                        <Card edge>
                            {status === 'success' ? (
                                <div className="h27-stack" role="status">
                                    <Headline size="card">Message sent</Headline>
                                    <p>Thank you. We'll get back to you soon.</p>
                                    <div><TagButton variant="outline" onClick={() => setStatus('idle')}>Send another</TagButton></div>
                                </div>
                            ) : (
                                <form onSubmit={submit} className="p27-form">
                                    <Headline size="card">Send a message</Headline>
                                    <TextField label="Full name" required autoComplete="name" value={form.name} onChange={set('name')} />
                                    <div className="p27-pair">
                                        <TextField label="Email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
                                        <TextField label="Phone" type="tel" inputMode="tel" required autoComplete="tel" placeholder="07XX XXX XXX" value={form.phone} onChange={set('phone')} />
                                    </div>
                                    <TextField label="Subject" required value={form.subject} onChange={set('subject')} />
                                    <div className="k-field">
                                        <label htmlFor={messageId}>Message<span aria-hidden="true"> *</span></label>
                                        <textarea id={messageId} className="k-input" required rows={5} value={form.message} onChange={(ev) => set('message')(ev.target.value)} />
                                    </div>
                                    <ErrorNote message={error} />
                                    <div><TagButton type="submit" waiting={status === 'submitting'}>{status === 'submitting' ? 'Sending' : 'Send message'}</TagButton></div>
                                </form>
                            )}
                        </Card>
                    </div>
                </Section>

                <section className="p27-map" aria-label="Where to find us">
                    <iframe
                        title="Map to Ulinzi Sports Complex"
                        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3988.7438949984935!2d36.787552375827794!3d-1.329716135676906!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x182f117e8b602a2d%3A0xcbadd496b3d4d07d!2sUlinzi%20Sports%20Complex%20-%20Langata!5e0!3m2!1sen!2ske!4v1770886515720!5m2!1sen!2ske"
                        allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                    />
                    <Card edge className="h27-stack">
                        <Eyebrow>Where we ride</Eyebrow>
                        <Headline size="card">Ulinzi Sports Complex</Headline>
                        <p>Lang'ata, Nairobi</p>
                        <div><a className="k-tag k-tag--line" href="https://maps.app.goo.gl/FqXgWrtojwBmY5GJA" target="_blank" rel="noopener noreferrer">Get directions</a></div>
                    </Card>
                </section>
            </div>
        </>
    );
};

export default ContactUs;
