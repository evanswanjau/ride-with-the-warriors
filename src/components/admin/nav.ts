import type { IconType } from 'react-icons';
import {
    LuBike, LuCalendarDays, LuChartColumn, LuHeartHandshake, LuHourglass, LuIdCard, LuInbox, LuLayoutDashboard,
    LuMailCheck, LuMessageSquareText, LuScanLine, LuSend, LuShare2, LuShieldCheck, LuTag,
    LuTicket, LuUsers, LuWallet,
} from 'react-icons/lu';
import { can, type Area } from './access';
import { hasRole } from './roles';

export interface NavItem {
    /** Path under /admin; '' is the Overview. */
    path: string;
    label: string;
    icon: IconType;
    /** Shown to someone with any of these areas; without it, only to a super admin. The server refuses the others anyway. */
    needs?: Area[];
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
            { path: '', label: 'Overview', icon: LuLayoutDashboard, needs: ['registrations', 'money', 'messages', 'events'] },
            { path: 'analytics', label: 'Analytics', icon: LuChartColumn, needs: ['registrations', 'money'] },
        ],
    },
    {
        title: 'Riders',
        items: [
            { path: 'registrations', label: 'Registrations', icon: LuUsers, needs: ['registrations'] },
            { path: 'checkin', label: 'Check-in', icon: LuScanLine, needs: ['checkin', 'bikes'] },
            { path: 'bibs', label: 'Bibs', icon: LuIdCard, needs: ['registrations'] },
            { path: 'bike-hires', label: 'Bike Hires', icon: LuBike, needs: ['bikes'] },
            { path: 'waitlist', label: 'Waiting list', icon: LuHourglass, needs: ['registrations'] },
        ],
    },
    {
        title: 'Money',
        items: [
            { path: 'payments', label: 'Payments', icon: LuWallet, needs: ['money'] },
            { path: 'raffle', label: 'Raffle', icon: LuTicket, needs: ['money'] },
            { path: 'donations', label: 'Donations', icon: LuHeartHandshake, needs: ['money'] },
        ],
    },
    {
        title: 'Outreach',
        items: [
            { path: 'communications', label: 'Communications', icon: LuSend, needs: ['messages'] },
            { path: 'sent', label: 'Sent messages', icon: LuMailCheck, needs: ['messages'] },
            { path: 'enquiries', label: 'Contact messages', icon: LuInbox, needs: ['messages'] },
            { path: 'referrals', label: 'Referrals', icon: LuShare2, needs: ['messages'] },
            { path: 'feedback', label: 'Feedback', icon: LuMessageSquareText, needs: ['messages'] },
        ],
    },
    {
        title: 'Setup',
        items: [
            { path: 'events', label: 'Events', icon: LuCalendarDays, needs: ['events'] },
            { path: 'pricing', label: 'Pricing', icon: LuTag, needs: ['events'] },
            { path: 'admins', label: 'Admins', icon: LuShieldCheck },
        ],
    },
];

type Account = { role?: string; areas?: string[] } | null;
const OVERVIEW = NAV_GROUPS[0].items[0];

const shows = (admin: Account, item: NavItem) => (item.needs ? item.needs.some(a => can(admin, a)) : hasRole(admin, 'super_admin'));

/** The groups and pages this person has. */
export const menuFor = (admin: Account): NavGroup[] =>
    NAV_GROUPS.map(g => ({ ...g, items: g.items.filter(i => shows(admin, i)) })).filter(g => g.items.length > 0);

/** The menu page an address belongs to: a rider's page to Registrations. An unknown one shows the Overview. */
export function pageOf(address: string): NavItem {
    const path = address.split(/[?#]/)[0].replace(/^\/admin\/?/, '').split('/')[0];
    return NAV_GROUPS.flatMap(g => g.items).find(i => i.path === path) ?? OVERVIEW;
}

export const mayOpen = (admin: Account, address: string): boolean => shows(admin, pageOf(address));

/** Where they start: the desks have no Overview. */
export const firstPage = (admin: Account): string => (shows(admin, OVERVIEW) || !mayOpen(admin, '/admin/checkin') ? '/admin' : '/admin/checkin');
