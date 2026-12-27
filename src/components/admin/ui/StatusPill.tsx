import { statusWord } from './format';

/** A status in words. Settled ones stay quiet; the ones someone still has to act on are marked. */
export function StatusPill({ status, word }: { status: string; /** When the page has its own word for it. */ word?: string }) {
    return <span className={`ad-badge ad-badge-${status.toLowerCase()}`}>{word ?? statusWord(status)}</span>;
}
