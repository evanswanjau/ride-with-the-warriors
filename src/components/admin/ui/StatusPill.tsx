import type { IconType } from 'react-icons';
import { LuBan, LuBike, LuCheck, LuCircleAlert, LuClock, LuGift, LuHourglass, LuX } from 'react-icons/lu';
import { statusWord } from './format';

type Tone = 'good' | 'todo' | 'bad' | 'info' | 'quiet';
const LOOK: Record<string, [Tone, IconType]> = {
    PAID: ['good', LuCheck], CONFIRMED: ['good', LuCheck], COMPLETED: ['good', LuCheck], ACTIVE: ['good', LuCheck], RETURNED: ['good', LuCheck],
    COMPLEMENTARY: ['info', LuGift], COLLECTED: ['info', LuBike],
    UNPAID: ['todo', LuClock], PENDING: ['todo', LuClock], FLAGGED: ['todo', LuCircleAlert],
    FAILED: ['bad', LuX],
    EXPIRED: ['quiet', LuHourglass], CANCELLED: ['quiet', LuBan], INACTIVE: ['quiet', LuBan], DISABLED: ['quiet', LuBan],
};

/** A status in words, with its own mark and colour: green is settled, amber waits for someone, red went wrong, grey is over. */
export function StatusPill({ status, word }: { status: string; /** When the page has its own word for it. */ word?: string }) {
    const [tone, Icon] = LOOK[status] ?? ['quiet', null];
    return <span className={`ad-badge is-${tone}`}>{Icon && <Icon aria-hidden />}{word ?? statusWord(status)}</span>;
}
