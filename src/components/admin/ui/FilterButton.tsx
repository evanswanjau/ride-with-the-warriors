import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { LuChevronDown, LuPlus, LuX } from 'react-icons/lu';
import type { IconType } from 'react-icons';

/** A list under its button: closes on Escape, a click elsewhere or tabbing out, and stays inside the screen. */
function Popup({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
    const box = useRef<HTMLDivElement>(null);
    const close = useRef(onClose);
    useEffect(() => { close.current = onClose; });

    useLayoutEffect(() => {
        const el = box.current!;
        const place = () => {
            el.style.left = '0px';
            const { left, right } = el.getBoundingClientRect();
            const edge = document.documentElement.clientWidth - 16;
            if (right > edge) el.style.left = `${Math.max(edge - right, 16 - left)}px`;
        };
        place();
        window.addEventListener('resize', place);
        return () => window.removeEventListener('resize', place);
    }, []);

    useEffect(() => {
        const holder = box.current!.parentElement!;
        box.current!.querySelector<HTMLElement>('input, button')?.focus({ preventScroll: true });
        const outside = (e: Event) => { if (!holder.contains(e.target as Node)) close.current(); };
        const key = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            holder.querySelector('button')?.focus();
            close.current();
        };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        document.addEventListener('keydown', key);
        return () => {
            document.removeEventListener('pointerdown', outside);
            document.removeEventListener('focusin', outside);
            document.removeEventListener('keydown', key);
        };
    }, []);

    return <div ref={box} className="ui-pop" role="group" aria-label={label}>{children}</div>;
}

interface FilterButtonProps {
    label: string;
    /** What is chosen ("Blitz"); empty when the filter is off. */
    value: string;
    onClear: () => void;
    open: boolean;
    onOpen: (open: boolean) => void;
    /** The list: a TickList or a DateRange. */
    children: ReactNode;
}

/** A filter as a small button that opens its list. On, it turns green, shows its value and has an x. */
export function FilterButton({ label, value, onClear, open, onOpen, children }: FilterButtonProps) {
    return (
        <div className="ui-filter">
            <div className={`ui-filter-box${value ? ' is-on' : ''}${open ? ' is-open' : ''}`}>
                <button type="button" aria-expanded={open} onClick={() => onOpen(!open)}>{label}{value ? <b>{value}</b> : <LuChevronDown aria-hidden />}</button>
                {value && <button type="button" className="ui-filter-x" aria-label={`Remove filter ${label}`} onClick={onClear}><LuX aria-hidden /></button>}
            </div>
            {open && <Popup label={label} onClose={() => onOpen(false)}>{children}</Popup>}
        </div>
    );
}

export interface TickOption {
    value: string;
    label: string;
    /** Riders (or rows) behind the option; left out while it loads. */
    count?: number;
}

/** Tick as many as wanted; the list behind follows at once. */
export function TickList({ options, chosen, onChange }: { options: TickOption[]; chosen: string[]; onChange: (chosen: string[]) => void }) {
    const toggle = (v: string) => onChange(chosen.includes(v) ? chosen.filter(c => c !== v) : [...chosen, v]);
    return options.map(o => (
        <label key={o.value} className="ui-pop-row">
            <input type="checkbox" checked={chosen.includes(o.value)} onChange={() => toggle(o.value)} />
            {o.label}
            {o.count !== undefined && <em>{o.count.toLocaleString()}</em>}
        </label>
    ));
}

interface MoreFiltersProps {
    items: { key: string; label: string; icon: IconType }[];
    open: boolean;
    onOpen: (open: boolean) => void;
    onPick: (key: string) => void;
}

/** "+ More filters": the ones not in the row yet. */
export function MoreFilters({ items, open, onOpen, onPick }: MoreFiltersProps) {
    if (items.length === 0) return null;
    return (
        <div className="ui-filter">
            <button type="button" className="ui-more" aria-expanded={open} onClick={() => onOpen(!open)}><LuPlus aria-hidden />More filters</button>
            {open && (
                <Popup label="More filters" onClose={() => onOpen(false)}>
                    {items.map(({ key, label, icon: Icon }) => <button key={key} type="button" className="ui-pop-row" onClick={() => onPick(key)}><Icon aria-hidden />{label}</button>)}
                </Popup>
            )}
        </div>
    );
}
