import type { IconType } from 'react-icons';
import {
    PiBicycleFill, PiCalendarCheckFill, PiChartBarFill, PiChatCircleDotsFill, PiHandHeartFill,
    PiHouseFill, PiIdentificationBadgeFill, PiPaperPlaneTiltFill, PiQrCodeFill, PiShieldCheckFill,
    PiTagFill, PiTicketFill, PiUserListFill, PiUsersThreeFill, PiWalletFill,
} from 'react-icons/pi';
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
            { path: '', label: 'Overview', icon: PiHouseFill },
            { path: 'analytics', label: 'Analytics', icon: PiChartBarFill },
        ],
    },
    {
        title: 'Riders',
        items: [
            { path: 'registrations', label: 'Registrations', icon: PiUserListFill },
            { path: 'checkin', label: 'Check-in', icon: PiQrCodeFill },
            { path: 'bibs', label: 'Bibs', icon: PiIdentificationBadgeFill },
            { path: 'bike-hires', label: 'Bike Hires', icon: PiBicycleFill },
        ],
    },
    {
        title: 'Money',
        items: [
            { path: 'payments', label: 'Payments', icon: PiWalletFill },
            { path: 'raffle', label: 'Raffle', icon: PiTicketFill },
            { path: 'donations', label: 'Donations', icon: PiHandHeartFill },
        ],
    },
    {
        title: 'Outreach',
        items: [
            { path: 'communications', label: 'Communications', icon: PiPaperPlaneTiltFill },
            { path: 'referrals', label: 'Referrals', icon: PiUsersThreeFill },
            { path: 'feedback', label: 'Feedback', icon: PiChatCircleDotsFill },
        ],
    },
    {
        title: 'Setup',
        items: [
            { path: 'events', label: 'Events', icon: PiCalendarCheckFill },
            { path: 'pricing', label: 'Pricing', icon: PiTagFill },
            { path: 'admins', label: 'Admins', icon: PiShieldCheckFill, minRole: 'super_admin' },
        ],
    },
];
