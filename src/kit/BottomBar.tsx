import type { ReactNode } from 'react';

/**
 * Pinned to the bottom of phone flows: a one-line summary with the total, the one main
 * button, then "Back". A long summary is cut with an ellipsis; the total never wraps.
 */
export function BottomBar({ summary, total, action, back }: {
    summary: ReactNode;
    total?: ReactNode;
    action: ReactNode;
    back?: ReactNode;
}) {
    return (
        <div className="k-bar">
            <div className="k-bar__line">
                <span className="k-bar__summary">{summary}</span>
                {total !== undefined && <span className="k-bar__total">{total}</span>}
            </div>
            {action}
            {back && <div className="k-bar__back">{back}</div>}
        </div>
    );
}
