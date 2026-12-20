import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuChevronLeft, LuTriangleAlert, LuInfo, LuCircleCheck } from 'react-icons/lu';
import { TagButton, WaitDot } from '../kit';
import { usePortalData } from './PortalData';
import { statusKind, statusLabel } from './format';

/** A payment status in words. The dot only repeats what the words say. */
export function StatusChip({ status }: { status: string }) {
    return <span className={`k-chip rp-chip rp-chip--${statusKind(status)}`}>{statusLabel(status)}</span>;
}

/** The dark top of a screen: the title (it stays in view on phones), then `children` under it. With `back`, a back button to that path. */
export function ScreenHeader({ title, back, children }: { title: ReactNode; back?: string; children?: ReactNode }) {
    const navigate = useNavigate();
    return (
        <>
            <header className={`k-dark rp-top${children ? ' rp-top--more' : ''}`}>
                {back && (
                    <button type="button" className="rp-back" aria-label="Back" onClick={() => navigate(back)}>
                        <LuChevronLeft size={24} aria-hidden />
                    </button>
                )}
                <h1>{title}</h1>
            </header>
            {children && <div className="k-dark rp-under">{children}</div>}
        </>
    );
}

export function Callout({ kind, children }: { kind: 'warn' | 'info' | 'ok' | 'error'; children: ReactNode }) {
    const Icon = kind === 'warn' || kind === 'error' ? LuTriangleAlert : kind === 'ok' ? LuCircleCheck : LuInfo;
    return (
        <div className={`rp-callout rp-callout--${kind}`} role={kind === 'error' ? 'alert' : undefined}>
            <Icon size={22} aria-hidden />
            <div>{children}</div>
        </div>
    );
}

/** What a screen shows in place of its entries: still loading, or could not load, with a way to try again. */
export function LoadState({ text = 'Loading…' }: { text?: string }) {
    const { history, loading, error, reload } = usePortalData();
    if (error) {
        return (
            <div className="rp-stack">
                <Callout kind="error">{error}</Callout>
                <TagButton variant="outline" className="rp-start" onClick={() => void reload()}>Try again</TagButton>
            </div>
        );
    }
    if (history || !loading) return null;
    return (
        <div className="rp-stack" role="status">
            <p><WaitDot /> {text}</p>
            <div className="rp-skel" aria-hidden />
            <div className="rp-skel" aria-hidden />
        </div>
    );
}

/** Nothing here yet: a dashed card with what to do about it. */
export const Empty = ({ children }: { children: ReactNode }) => <div className="rp-empty">{children}</div>;

/** One field for the whole 6-digit code, so paste and SMS autofill work. */
export function CodeInput({ id, value, onChange }: { id: string; value: string; onChange: (v: string) => void }) {
    return (
        <input
            id={id}
            className="k-input rp-code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            value={value}
            onChange={e => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
        />
    );
}

/** Reads a server error body ({ error: { message } }) or falls back to `fallback`. */
// eslint-disable-next-line react-refresh/only-export-components
export async function errorMessage(res: Response, fallback: string): Promise<string> {
    try {
        const data = await res.json();
        return data?.error?.message || fallback;
    } catch {
        return fallback;
    }
}
