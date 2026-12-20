/** Links of the 2027 menu and footer. */
import { isOn } from '../../config/features';

interface NavItem { label: string; to: string }

const donate: NavItem[] = isOn('donate') ? [{ label: 'Donate', to: '/donate' }] : [];
const raffle: NavItem = { label: 'Raffle', to: '/raffle/step/1' };

export const MENU27: NavItem[] = [
    { label: 'Circuits', to: '/circuits' },
    { label: 'About', to: '/about' },
    { label: 'Gallery', to: '/gallery' },
    { label: 'FAQs', to: '/faqs' },
    { label: 'Contact', to: '/contact' },
    ...donate,
    raffle,
];

/** The footer adds the main button and Log in to "Get involved". */
export const FOOTER27: { title: string; links: NavItem[] }[] = [
    {
        title: 'The ride',
        links: [
            { label: 'Home', to: '/' },
            { label: 'About', to: '/about' },
            { label: 'Circuits', to: '/circuits' },
            { label: 'Results', to: '/results' },
            { label: 'FAQs', to: '/faqs' },
            { label: 'Contact', to: '/contact' },
        ],
    },
    {
        title: 'Past rides',
        links: [
            { label: 'Photo gallery', to: '/gallery' },
        ],
    },
    { title: 'Get involved', links: [...donate, raffle] },
];
