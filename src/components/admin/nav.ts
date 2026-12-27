import type { IconType } from 'react-icons';
import {
    PiBicycle, PiBicycleFill, PiCalendarBlank, PiCalendarBlankFill, PiChartBar, PiChartBarFill,
    PiChatCircleText, PiChatCircleTextFill, PiCheckSquare, PiCheckSquareFill, PiClipboardText, PiClipboardTextFill,
    PiCreditCard, PiCreditCardFill, PiHandHeart, PiHandHeartFill, PiIdentificationCard, PiIdentificationCardFill,
    PiMegaphone, PiMegaphoneFill, PiShareNetwork, PiShareNetworkFill, PiShieldCheck, PiShieldCheckFill,
    PiSquaresFour, PiSquaresFourFill, PiTag, PiTagFill, PiTicket, PiTicketFill,
} from 'react-icons/pi';
import type { AdminRole } from './roles';

export interface NavItem {
    /** Path under /admin; '' is the Overview. */
    path: string;
    label: string;
    icon: IconType;
    /** The filled drawing, for the page that is open. */
    activeIcon: IconType;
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
            { path: '', label: 'Overview', icon: PiSquaresFour, activeIcon: PiSquaresFourFill },
            { path: 'analytics', label: 'Analytics', icon: PiChartBar, activeIcon: PiChartBarFill },
        ],
    },
    {
        title: 'Riders',
        items: [
            { path: 'registrations', label: 'Registrations', icon: PiClipboardText, activeIcon: PiClipboardTextFill },
            { path: 'checkin', label: 'Check-in', icon: PiCheckSquare, activeIcon: PiCheckSquareFill },
            { path: 'bibs', label: 'Bibs', icon: PiIdentificationCard, activeIcon: PiIdentificationCardFill },
            { path: 'bike-hires', label: 'Bike Hires', icon: PiBicycle, activeIcon: PiBicycleFill },
        ],
    },
    {
        title: 'Money',
        items: [
            { path: 'payments', label: 'Payments', icon: PiCreditCard, activeIcon: PiCreditCardFill },
            { path: 'raffle', label: 'Raffle', icon: PiTicket, activeIcon: PiTicketFill },
            { path: 'donations', label: 'Donations', icon: PiHandHeart, activeIcon: PiHandHeartFill },
        ],
    },
    {
        title: 'Outreach',
        items: [
            { path: 'communications', label: 'Communications', icon: PiMegaphone, activeIcon: PiMegaphoneFill },
            { path: 'referrals', label: 'Referrals', icon: PiShareNetwork, activeIcon: PiShareNetworkFill },
            { path: 'feedback', label: 'Feedback', icon: PiChatCircleText, activeIcon: PiChatCircleTextFill },
        ],
    },
    {
        title: 'Setup',
        items: [
            { path: 'events', label: 'Events', icon: PiCalendarBlank, activeIcon: PiCalendarBlankFill },
            { path: 'pricing', label: 'Pricing', icon: PiTag, activeIcon: PiTagFill },
            { path: 'admins', label: 'Admins', icon: PiShieldCheck, activeIcon: PiShieldCheckFill, minRole: 'super_admin' },
        ],
    },
];
