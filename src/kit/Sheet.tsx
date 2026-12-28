import { useEffect, useId, useRef, type ReactNode } from 'react';

/**
 * Bottom sheet on phones, centred dialog on desktop. Escape and the backdrop close it;
 * focus moves into the sheet when it opens and back to where it was when it closes.
 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const closeRef = useRef(onClose);
    const titleId = useId();

    useEffect(() => { closeRef.current = onClose; }, [onClose]);

    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const first = ref.current?.querySelector<HTMLElement>('input, select, textarea, button:not([data-sheet-close])');
        (first ?? ref.current)?.focus();
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
        document.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
            previous?.focus?.();
        };
    }, []);

    return (
        <div className="k-root k-scrim" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="k-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref} tabIndex={-1}>
                <div className="k-sheet__head">
                    <h2 id={titleId} className="k-sheet__title">{title}</h2>
                    <button type="button" className="k-sheet__close" aria-label="Close" data-sheet-close onClick={onClose}>
                        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
}
