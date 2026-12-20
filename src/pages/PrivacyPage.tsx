/** How riders' personal data is handled. Plain long text: change a clause only with the organisers. */
import { PAGES27 } from '../data/highlights';
import { Em } from '../kit';
import LegalPage, { type Clause } from './page27/LegalPage';

const CLAUSES: Clause[] = [
    {
        number: '01',
        id: 'collect',
        title: 'Information We Collect',
        body: 'We collect personal information provided by you during registration, including your name, email address, phone number, date of birth, gender, and emergency contact details. We may also collect technical data such as IP address and browser type when you visit our website.',
    },
    {
        number: '02',
        id: 'use',
        title: 'How We Use Your Data',
        body: 'Your personal data is used to manage your entry into the Event, communicate essential event information, ensure participant safety on the course, and provide timing and results services. We may also use anonymised aggregate data to improve future editions of Ride With The Warriors.',
    },
    {
        number: '03',
        id: 'sharing',
        title: 'Data Sharing',
        body: 'We share your data only with essential third parties required to deliver the event — including medical teams, chip timing providers, and official photography partners. We do not sell, rent, or trade your personal information to any third party for commercial purposes.',
    },
    {
        number: '04',
        id: 'security',
        title: 'Data Security',
        body: 'We implement appropriate technical and organisational measures to protect your personal data against unauthorised access, accidental loss, or alteration. Data is stored on encrypted servers and access is restricted to authorised personnel only.',
    },
    {
        number: '05',
        id: 'rights',
        title: 'Your Rights',
        body: 'You have the right to access, correct, or request the deletion of your personal data at any time. You may also object to or restrict certain processing. To exercise any of these rights, please contact our data officer at info@airbornefraternity.org.',
    },
    {
        number: '06',
        id: 'cookies',
        title: 'Cookies & Tracking',
        body: 'Our website uses cookies to improve your browsing experience and analyse traffic patterns. You may disable cookies through your browser settings; however, some features of the site may not function correctly as a result.',
    },
    {
        number: '07',
        id: 'updates',
        title: 'Policy Updates',
        body: 'We may update this Privacy Policy from time to time. Any material changes will be communicated via email or a prominent notice on our website. Continued use of our services after such notice constitutes acceptance of the revised policy.',
    },
];

const PrivacyPage = () => (
    <LegalPage
        photo={PAGES27.valley}
        position="50% 60%"
        title={<>Privacy <Em>policy</Em></>}
        lead="Your privacy is important to us. This policy explains how we handle your personal data during the registration and event process."
        clauses={CLAUSES}
        end={{
            eyebrow: 'Get in touch',
            title: 'Questions about your data?',
            text: "Reach out to our data officer and we'll respond within 48 hours.",
            other: { to: '/terms-and-conditions', label: 'Terms & conditions' },
        }}
    />
);

export default PrivacyPage;
