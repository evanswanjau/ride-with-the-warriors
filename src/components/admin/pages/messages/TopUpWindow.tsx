import { Button } from '../../ui/Button';
import Facts from '../../ui/Facts';
import Window from '../../ui/Window';

/** How to buy more SMS credits (M-Pesa pay bill). */
export default function TopUpWindow({ onRefresh, onClose }: { onRefresh: () => void; onClose: () => void }) {
    return (
        <Window small title="Top up SMS credits" sub="On your phone, open M-Pesa and choose Pay Bill." onClose={onClose}>
            <Facts facts={[['Business number', '4093753'], ['Account', 'Airborne'], ['Amount', 'Any amount']]} />
            <p className="cm-note">The credits arrive in the TextSMS account after the payment.</p>
            <div className="ui-win-end">
                <Button kind="quiet" onClick={onClose}>Close</Button>
                <Button kind="main" onClick={() => { onRefresh(); onClose(); }}>I have paid</Button>
            </div>
        </Window>
    );
}
