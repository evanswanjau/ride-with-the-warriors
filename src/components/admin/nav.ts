import type { AdminRole } from './roles';

export interface NavItem {
    /** Path under /admin; '' is the Overview. */
    path: string;
    label: string;
    /** Hidden from admins below this role (the server refuses them anyway). */
    minRole?: AdminRole;
}

export interface NavGroup {
    /** Shown above the group; the first group has none. */
    title?: string;
    items: NavItem[];
}

/** Menu groups, in order. Paths are the old ?view names, so saved links still work. */
export const NAV_GROUPS: NavGroup[] = [
    {
        items: [
            { path: '', label: 'Overview' },
            { path: 'analytics', label: 'Analytics' },
        ],
    },
    {
        title: 'Riders',
        items: [
            { path: 'registrations', label: 'Registrations' },
            { path: 'checkin', label: 'Check-in' },
            { path: 'bibs', label: 'Bibs' },
            { path: 'bike-hires', label: 'Bike Hires' },
        ],
    },
    {
        title: 'Money',
        items: [
            { path: 'payments', label: 'Payments' },
            { path: 'raffle', label: 'Raffle' },
            { path: 'donations', label: 'Donations' },
        ],
    },
    {
        title: 'Outreach',
        items: [
            { path: 'communications', label: 'Communications' },
            { path: 'referrals', label: 'Referrals' },
            { path: 'feedback', label: 'Feedback' },
        ],
    },
    {
        title: 'Setup',
        items: [
            { path: 'events', label: 'Events' },
            { path: 'pricing', label: 'Pricing' },
            { path: 'admins', label: 'Admins', minRole: 'super_admin' },
        ],
    },
];
