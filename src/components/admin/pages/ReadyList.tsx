import { LuCircleAlert, LuCircleCheck } from 'react-icons/lu';
import type { EventReadiness } from '../../../adminTypes';

/** What must be in place before registration opens, what is missing first. */
export default function ReadyList({ checks }: { checks: EventReadiness['checks'] }) {
    return (
        <ul className="ev-ready">
            {[...checks].sort((a, b) => Number(a.ok) - Number(b.ok)).map(c => (
                <li key={c.key} className={c.ok ? undefined : 'is-missing'}>
                    {c.ok ? <LuCircleCheck role="img" aria-label="Done" /> : <LuCircleAlert role="img" aria-label="Missing" />}{c.message}
                </li>
            ))}
        </ul>
    );
}
