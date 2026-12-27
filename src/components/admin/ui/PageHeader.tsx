import type { ReactNode } from 'react';

export default function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
    return (
        <div className="ad-page-head">
            <h1 className="ad-page-title">{title}</h1>
            {actions}
        </div>
    );
}
