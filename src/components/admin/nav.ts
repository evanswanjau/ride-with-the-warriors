import type { IconType } from 'react-icons';
import type { AdminRole } from './roles';
import {
    AiOutlineBarChart, AiOutlineCalendar, AiOutlineCheckSquare, AiOutlineDashboard, AiOutlineDollar, AiOutlineGift, AiOutlineHeart, AiOutlineIdcard,
    AiOutlineLink, AiOutlineMessage, AiOutlineSafety, AiOutlineStar, AiOutlineTable, AiOutlineTeam,
} from 'react-icons/ai';
import { BiCycling } from 'react-icons/bi';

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
            { path: '', label: 'Overview', icon: AiOutlineDashboard },
            { path: 'analytics', label: 'Analytics', icon: AiOutlineBarChart },
        ],
    },
    {
        title: 'Riders',
        items: [
            { path: 'registrations', label: 'Registrations', icon: AiOutlineTeam },
            { path: 'checkin', label: 'Check-in', icon: AiOutlineCheckSquare },
            { path: 'bibs', label: 'Bibs', icon: AiOutlineIdcard },
            { path: 'bike-hires', label: 'Bike Hires', icon: BiCycling },
        ],
    },
    {
        title: 'Money',
        items: [
            { path: 'payments', label: 'Payments', icon: AiOutlineDollar },
            { path: 'raffle', label: 'Raffle', icon: AiOutlineGift },
            { path: 'donations', label: 'Donations', icon: AiOutlineHeart },
        ],
    },
    {
        title: 'Outreach',
        items: [
            { path: 'communications', label: 'Communications', icon: AiOutlineMessage },
            { path: 'referrals', label: 'Referrals', icon: AiOutlineLink },
            { path: 'feedback', label: 'Feedback', icon: AiOutlineStar },
        ],
    },
    {
        title: 'Setup',
        items: [
            { path: 'events', label: 'Events', icon: AiOutlineCalendar },
            { path: 'pricing', label: 'Pricing', icon: AiOutlineTable },
            { path: 'admins', label: 'Admins', icon: AiOutlineSafety, minRole: 'super_admin' },
        ],
    },
];
