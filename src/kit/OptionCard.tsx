import type { ReactNode } from 'react';

/** A choice as a card with a real radio (or checkbox) inside. Selected: white fill and a 6px yellow edge. */
export function OptionCard({ name, value, checked, onChange, title, children, type = 'radio' }: {
    name: string;
    value: string;
    checked: boolean;
    onChange: (value: string) => void;
    title: ReactNode;
    children?: ReactNode;
    type?: 'radio' | 'checkbox';
}) {
    return (
        <label className={checked ? 'k-opt k-opt--on' : 'k-opt'}>
            <input type={type} name={name} value={value} checked={checked} onChange={() => onChange(value)} />
            <span className="k-opt__body">
                <strong className="k-opt__title">{title}</strong>
                {children && <span className="k-opt__text">{children}</span>}
            </span>
        </label>
    );
}

/** A plain checkbox with its words beside it, at least 44px tall. */
export function CheckRow({ checked, onChange, children }: { checked: boolean; onChange: (checked: boolean) => void; children: ReactNode }) {
    return (
        <label className="k-check">
            <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            <span>{children}</span>
        </label>
    );
}
