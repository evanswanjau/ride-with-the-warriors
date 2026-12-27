import type { IconType } from 'react-icons';
import {
    LuBike, LuCalendarDays, LuChartColumn, LuHeartHandshake, LuIdCard, LuLayoutDashboard,
    LuMessageSquareText, LuScanLine, LuSend, LuShare2, LuShieldCheck, LuTag,
    LuTicket, LuUsers, LuWallet,
} from 'react-icons/lu';
import type { AdminRole } from './roles';

export interface NavItem {
    /** Path under /admin; '' is the Overview. */
    path: string;
    label: string;
    icon: IconType;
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
            { path: '', label: 'Overview', icon: LuLayoutDashboard },
            { path: 'analytics', label: 'Analytics', icon: LuChartColumn },
        ],
    },
    {
        title: 'Riders',
        items: [
            { path: 'registrations', label: 'Registrations', icon: LuUsers },
            { path: 'checkin', label: 'Check-in', icon: LuScanLine },
            { path: 'bibs', label: 'Bibs', icon: LuIdCard },
            { path: 'bike-hires', label: 'Bike Hires', icon: LuBike },
        ],
    },
    {
        title: 'Money',
        items: [
            { path: 'payments', label: 'Payments', icon: LuWallet },
            { path: 'raffle', label: 'Raffle', icon: LuTicket },
            { path: 'donations', label: 'Donations', icon: LuHeartHandshake },
        ],
    },
    {
        title: 'Outreach',
        items: [
            { path: 'communications', label: 'Communications', icon: LuSend },
            { path: 'referrals', label: 'Referrals', icon: LuShare2 },
            { path: 'feedback', label: 'Feedback', icon: LuMessageSquareText },
        ],
    },
    {
        title: 'Setup',
        items: [
            { path: 'events', label: 'Events', icon: LuCalendarDays },
            { path: 'pricing', label: 'Pricing', icon: LuTag },
            { path: 'admins', label: 'Admins', icon: LuShieldCheck, minRole: 'super_admin' },
        ],
    },
];
