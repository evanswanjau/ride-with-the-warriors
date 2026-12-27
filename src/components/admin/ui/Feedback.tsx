import type { ReactNode } from 'react';
import { AiOutlineExclamationCircle } from 'react-icons/ai';

/** Red error bar with one action (Retry or Close). */
export function ErrorBanner({ message, actionLabel = 'Retry', onAction }: { message: string; actionLabel?: string; onAction?: () => void }) {
    return (
        <div className="ad-error">
            <AiOutlineExclamationCircle />
            <span>{message}</span>
            {onAction && <button className="ad-banner-btn" onClick={onAction}>{actionLabel}</button>}
        </div>
    );
}

export function SuccessBanner({ message, onClose }: { message: string; onClose: () => void }) {
    return (
        <div className="ad-success">
            <span>{message}</span>
            <button className="ad-banner-btn" onClick={onClose}>Close</button>
        </div>
    );
}

export function LoadingOverlay() {
    return <div className="ad-loading-overlay"><div className="ad-spinner" /></div>;
}

/** Centred grey message in a panel: "Loading…", "Nothing found." */
export function EmptyState({ children }: { children: ReactNode }) {
    return <div className="ad-empty">{children}</div>;
}

/** Table header row from a list of column names. */
export function TableHead({ columns }: { columns: readonly string[] }) {
    return <thead><tr>{columns.map(h => <th key={h} className="ad-th">{h}</th>)}</tr></thead>;
}

/** One full-width cell for "Loading…" or "None found." */
export function TableMessage({ colSpan, children }: { colSpan: number; children: ReactNode }) {
    return <tr><td colSpan={colSpan}><div className="ad-empty">{children}</div></td></tr>;
}
