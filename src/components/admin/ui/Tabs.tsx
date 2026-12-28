interface Tab {
    value: string;
    label: string;
    /** Left out while it loads. */
    count?: number;
    /** Amber count: these wait for someone. */
    todo?: boolean;
}

/** The list's main split, with how many are in each. */
export default function Tabs({ label, tabs, value, onPick }: { label: string; tabs: Tab[]; value: string; onPick: (value: string) => void }) {
    return (
        <div className="rg-tabs" role="group" aria-label={label}>
            {tabs.map(t => (
                <button key={t.value} type="button" aria-pressed={t.value === value} onClick={() => onPick(t.value)}>
                    {t.label} <span className={t.todo && t.count ? 'is-todo' : undefined}>{t.count?.toLocaleString() ?? ''}</span>
                </button>
            ))}
        </div>
    );
}
