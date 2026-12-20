/** The 2027 FAQs: short answers in groups, as native <details> rows. */
import { PAGES27 } from '../data/highlights';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { useEdition } from '../hooks/useEdition';
import { Em, Eyebrow, Headline, Section, TagLink } from '../kit';
import PageHero from './page27/PageHero';

interface Group { id: string; label: string; title: string; items: [question: string, answer: string][] }

const FaqGroup = ({ g }: { g: Group }) => (
    <div id={g.id} className="p27-faq">
        <div className="h27-stack"><Eyebrow>{g.label}</Eyebrow><Headline size="card">{g.title}</Headline></div>
        <div>
            {g.items.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
    </div>
);

const Faqs = () => {
    const e = useEdition();
    const { event } = useCurrentEvent();
    const when = `${e.rideDay ? ` on ${e.rideDay}` : ''}${e.venue ? ` at ${e.venue}` : ''}`;
    const cap = e.riderCap ? `, or when all ${e.riderCap.toLocaleString('en-US')} places are taken` : '';

    const ride: Group[] = [
        {
            id: 'ride', label: 'The ride', title: 'About the day',
            items: [
                ['What is Ride With The Warriors?', 'A cycling event by the KDF Airborne Fraternity. Soldiers, families, companies and civilians ride together.'],
                ['When and where is it?', `The ride is${when || ' on a date to be announced'}. Every route starts and finishes there.`],
                ['What is the theme?', "Riding for the Warrior Within. We raise awareness of soldiers' mental health: serving personnel, veterans and their families."],
                ['Who can take part?', 'Everyone: soldiers, civilians, company teams, families with children and visitors from other countries.'],
                ['I have a disability. Can I ride?', 'Please contact us and tell us what you need.'],
            ],
        },
        {
            id: 'routes', label: 'The routes', title: 'Distances',
            items: [
                ['Which routes are there?', 'Four. Blitz (120 km) and Recon (60 km) are races. The Corporate Challenge (30 km) and Family Fun Ride (5 km) are not.'],
                ['What time do we start?', 'Blitz 7:00 am, Recon 7:30 am, Corporate Challenge 8:30 am, Family Fun Ride 10:00 am.'],
                ['Where does the family ride go?', 'It stays inside Ulinzi Sports Complex. Cubs are 4 to 8, Champs are 9 to 13, and parents ride along as Tigers.'],
                ['Is there water on the way?', 'Yes. Water and snack points are placed every 10 km on the longer routes.'],
            ],
        },
        {
            id: 'register', label: 'Registration', title: 'Signing up',
            items: [
                ['When does registration open?', e.opensLabel ? `On ${e.opensLabel}.${e.closesLabel ? ` It closes on ${e.closesLabel}${cap}.` : ''}` : 'The date will be announced soon.'],
                ['How much does it cost?', 'Fees for each route are on the Circuits page. Military personnel ride free.'],
                ['What do I need to register?', 'Your name, date of birth, gender, phone and email, ID, passport or service number, kit size and an emergency contact.'],
                ['Does my date of birth need to match my ID?', 'Yes. Your name and date of birth must match your ID, passport or birth certificate. Bring it to kit collection and on ride day. If they do not match, you cannot start and there is no refund.'],
                ['Can someone else ride in my place?', 'No. Your bib is for you only. If you swap bibs, both riders are disqualified and may be banned from future rides.'],
                ['Will I get a refund if I cannot make it on the day?', 'No. Fees are not refunded, even if you miss the day, arrive after your route has started or are not allowed to start.'],
                ['Are there rules for teams?', 'Yes. A Blitz or Recon team has 5 riders, with at least one woman. A Corporate team has 3 to 5 riders, men or women.'],
                ['When do I collect my kit?', 'Two to three days before the ride. You get your bib number and event jersey.'],
            ],
        },
    ];
    const price: Group['items'] = event?.rafflePrice
        ? [['How much is a ticket?', `KES ${event.rafflePrice.toLocaleString('en-KE')}. Buy as many as you like.`]]
        : [];
    const raffle: Group = {
        id: 'raffle', label: 'The raffle', title: 'Tickets and draw',
        items: [
            ['Who can enter the raffle?', 'Anyone. You do not need to ride.'],
            ...price,
            ['What can I win?', 'Prizes will be announced closer to the ride.'],
            ['When is the draw?', `The draw takes place${when || ' on ride day'}, during the awards.`],
            ['Where does the money go?', "It supports soldiers' mental health."],
        ],
    };
    const prizes: Group = {
        id: 'prizes', label: 'Prizes', title: 'Awards',
        items: [
            ['Which routes have prizes?', 'The two races: Blitz (120 km) and Recon (60 km). The top three in each group win cash and trophies.'],
            ['How long do I have to collect my prize?', '30 days. Come in person with your ID. After that, prizes go to a charity chosen by the organisers.'],
        ],
    };

    return (
        <>
            <PageHero
                photo={PAGES27.peloton}
                position="55% 45%"
                eyebrow="Help"
                title={<>Good <Em>questions</Em></>}
                lead="Short answers about the ride, your entry and the raffle."
                tape={['The ride', 'Signing up', 'The raffle']}
            />
            <div className="k-root h27-page">
                <Section label="The ride and registration"><div className="k-wrap">{ride.map((g) => <FaqGroup key={g.id} g={g} />)}</div></Section>
                <Section tone="dark" label="The raffle"><div className="k-wrap"><FaqGroup g={raffle} /></div></Section>
                <Section label="Prizes"><div className="k-wrap"><FaqGroup g={prizes} /></div></Section>
                <Section tone="dark" label="Contact us">
                    <div className="k-wrap h27-split">
                        <div className="h27-stack"><Eyebrow>Not here?</Eyebrow><Headline size="section">Ask us anything</Headline></div>
                        <TagLink to="/contact" variant="gold">Contact us</TagLink>
                    </div>
                </Section>
            </div>
        </>
    );
};

export default Faqs;
