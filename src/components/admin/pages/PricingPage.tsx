import type { PricingCategory } from '../../../types';
import { circuitTitle, useCircuitOptions } from '../circuits';
import { usePricingCategories } from '../hooks/usePricingCategories';
import { EmptyState, ErrorBanner, TableHead } from '../ui/Feedback';
import PageHeader from '../ui/PageHeader';
import { useAdminShell } from '../useAdminShell';

const COLUMNS = ['Category', 'Type', 'Age Range', 'Colour', 'BIB Range', 'Remarks'];

export default function PricingPage() {
    // Loads the current event, so circuit names show.
    useCircuitOptions();
    const { year } = useAdminShell();
    const { categories, loading, error, reload } = usePricingCategories(year);
    const byCircuit = categories.reduce<Record<string, PricingCategory[]>>((acc, cat) => {
        (acc[cat.circuitId] ??= []).push(cat);
        return acc;
    }, {});

    return (
        <>
            {error && <ErrorBanner message={error} onAction={reload} />}
            <PageHeader title="Pricing Categories" />
            {loading ? <EmptyState>Loading…</EmptyState>
                : Object.keys(byCircuit).length === 0 ? <EmptyState>No categories found.</EmptyState>
                    : Object.entries(byCircuit).map(([circuitId, cats]) => (
                        <div key={circuitId} className="ad-panel">
                            <div className="ad-panel-head">
                                <div className="ad-panel-title">{circuitTitle(circuitId)}</div>
                                <span className="ad-sub">{cats.length} categories</span>
                            </div>
                            <div className="ad-table-wrap">
                                <table className="ad-table" style={{ minWidth: 700 }}>
                                    <TableHead columns={COLUMNS} />
                                    <tbody>
                                        {cats.map(cat => (
                                            <tr key={cat.id} className="ad-tr">
                                                <td className="ad-td ad-strong">{cat.categoryName}</td>
                                                <td className="ad-td">{cat.type}</td>
                                                <td className="ad-td">{cat.minAge != null && cat.maxAge != null ? `${cat.minAge}–${cat.maxAge}` : cat.familyCategory || 'All'}</td>
                                                <td className="ad-td"><div style={{ width: 32, height: 16, background: cat.hexColor, border: '1px solid var(--ad-border2)', borderRadius: 4 }} /></td>
                                                <td className="ad-td ad-mono">{cat.regRange}</td>
                                                <td className="ad-td">{cat.remarks || '—'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))}
        </>
    );
}
