/** Links of the 2027 menu and footer. */
import { ARCHIVE } from '../../config/edition';
import { isOn } from '../../config/features';

interface NavItem { label: string; to: string }

const donate: NavItem[] = isOn('donate') ? [{ label: 'Donate', to: '/donate' }] : [];
const raffle: NavItem = { label: 'Raffle', to: '/raffle/step/1' };

export const MENU27: NavItem[] = [
    { label: 'Circuits', to: '/circuits' },
    { label: 'About', to: '/about' },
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
            { label: 'FAQs', to: '/faqs' },
            { label: 'Contact', to: '/contact' },
        ],
    },
    {
        title: 'Past rides',
        links: [
            { label: 'Highlights', to: ARCHIVE.recap },
            { label: 'Photos', to: ARCHIVE.photos },
            { label: 'Race results', to: '/results' },
            { label: 'Raffle winners', to: '/raffle-winners' },
        ],
    },
    { title: 'Get involved', links: [...donate, raffle, { label: 'Give feedback', to: '/feedback' }] },
];
