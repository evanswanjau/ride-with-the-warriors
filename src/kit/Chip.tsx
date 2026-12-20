import type { ReactNode } from 'react';

/** Mono 13px, upper case, 1.5px ink border, fully rounded. For "Competitive", "Leisure" and status words. */
export function Chip({ children }: { children: ReactNode }) {
    return <span className="k-chip">{children}</span>;
}
