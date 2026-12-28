import { useEffect } from 'react';
import { LuCircleCheck } from 'react-icons/lu';

/** "Entry cancelled.": says what was done at the foot of the screen, then goes away. */
export default function Notice({ message, onClose }: { message: string | null; onClose: () => void }) {
    useEffect(() => {
        if (!message) return;
        const timer = setTimeout(onClose, 6000);
        return () => clearTimeout(timer);
    }, [message, onClose]);
    return <div role="status">{message && <div className="ui-notice"><LuCircleCheck aria-hidden />{message}</div>}</div>;
}
