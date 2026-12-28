import { useState, type FormEvent } from 'react';
import type { AdminReferral } from '../../../adminTypes';
import { adminApi } from '../api/adminApi';
import { useSave } from '../hooks/useSave';
import { Button } from '../ui/Button';
import { ErrorBanner } from '../ui/Feedback';
import { TextField } from '../ui/Field';
import Window from '../ui/Window';

interface Props {
    /** The code to edit; a new one without it. */
    referral?: AdminReferral;
    /** An example code for the chosen year. */
    year: number | undefined;
    onClose: () => void;
    onDone: (message: string) => void;
}

/** A new referral code, or a change to whose it is. The code itself stays: links with it are already out. */
export default function ReferralWindow({ referral, year, onClose, onDone }: Props) {
    const [form, setForm] = useState({
        code: referral?.code ?? '', influencerName: referral?.influencerName ?? '',
        influencerEmail: referral?.influencerEmail ?? '', influencerPhone: referral?.influencerPhone ?? '',
    });
    const [tried, setTried] = useState(false);
    const { busy, error, save } = useSave('The code could not be saved. Please try again.');
    const set = (patch: Partial<typeof form>) => setForm(f => ({ ...f, ...patch }));

    const mistakes = {
        influencerName: form.influencerName.trim() ? null : 'Write a name.',
        code: /^[A-Z0-9_-]+$/.test(form.code) || referral ? null : form.code ? 'Use letters and numbers only.' : 'Write a code.',
        influencerEmail: !form.influencerEmail.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.influencerEmail.trim()) ? null : 'Check the email.',
    };
    const errorOf = (key: keyof typeof mistakes) => (tried ? mistakes[key] : null);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setTried(true);
        if (Object.values(mistakes).some(Boolean)) return;
        const { code, ...details } = form;
        save(
            () => (referral ? adminApi.referrals.update(referral.id, details) : adminApi.referrals.create({ code, ...details })),
            () => onDone(referral ? 'Details saved.' : `Code ${code} is ready. Copy its link from the list.`),
        );
    };

    return (
        <Window title={referral ? `Edit ${referral.influencerName}` : 'New referral code'} sub={referral && `Code ${referral.code}`} person={referral?.influencerName} busy={busy} onClose={onClose}>
            <form onSubmit={submit} noValidate>
                <TextField label="Name" value={form.influencerName} onChange={e => set({ influencerName: e.target.value })} error={errorOf('influencerName')} wide={!!referral} />
                {!referral && <TextField label="Code" value={form.code} onChange={e => set({ code: e.target.value.toUpperCase().replace(/\s+/g, '') })} placeholder={`JANE${year ?? ''}`} maxLength={30} error={errorOf('code')} />}
                <TextField label="Email (optional)" type="email" value={form.influencerEmail} onChange={e => set({ influencerEmail: e.target.value })} error={errorOf('influencerEmail')} />
                <TextField label="Phone (optional)" type="tel" value={form.influencerPhone} onChange={e => set({ influencerPhone: e.target.value })} />
                {error && <ErrorBanner message={error} />}
                <div className="ui-win-end">
                    <Button kind="quiet" disabled={busy} onClick={onClose}>Close</Button>
                    <Button kind="main" type="submit" disabled={busy}>{busy ? 'Saving…' : referral ? 'Save changes' : 'Create code'}</Button>
                </div>
            </form>
        </Window>
    );
}
