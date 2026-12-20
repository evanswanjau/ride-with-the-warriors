import { TagLink } from '../../kit';
import { kes } from '../../register/fields';
import { Card } from '../../register/ui';

interface RaffleReviewProps {
    data: {
        firstName: string;
        lastName: string;
        email: string;
        phoneNumber?: string;
        idNumber: string;
        gender: string;
        quantity: string;
    };
    /** One ticket, from the event the server sends. */
    price: number;
    error?: string | null;
    unpaidEmail?: string | null;
}

/** Step 2: the details and the price, checked before paying. */
const RaffleReview = ({ data, price, error, unpaidEmail }: RaffleReviewProps) => {
    const count = parseInt(data.quantity);
    const rows: [string, string | undefined][] = [
        ['Full name', `${data.firstName} ${data.lastName}`],
        ['Gender', data.gender.charAt(0).toUpperCase() + data.gender.slice(1)],
        ['ID or passport', data.idNumber],
        ['Email', data.email],
        ['Phone', data.phoneNumber],
    ];
    return (
        <>
            {error && (
                <div className="r27-error r27-stack" role="alert">
                    <p className="k-error">{error}</p>
                    {unpaidEmail && (
                        <TagLink to={`/raffle/profile/email/${encodeURIComponent(unpaidEmail)}`} variant="outline" full>View &amp; pay your tickets</TagLink>
                    )}
                </div>
            )}
            <Card label="Your raffle entry">
                <dl className="r27-list r27-dl">
                    {rows.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                </dl>
                <div className="r27-row"><span>{data.quantity} {count === 1 ? 'ticket' : 'tickets'} at {kes(price)}</span></div>
                <p className="r27-total"><span>Total</span><b>{kes(count * price)}</b></p>
            </Card>
        </>
    );
};

export default RaffleReview;
