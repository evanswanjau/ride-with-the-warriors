import { LuArrowLeft } from 'react-icons/lu';
import { Link, useLocation } from 'react-router-dom';

/** Where a page was opened from. Links pass it as `state={{ back }}`; `state` is that page's own, so it can go back too. */
export interface Back {
    to: string;
    label: string;
    state?: unknown;
}

/** "Back to payments", when the page was opened from another one or has a usual place to go back to. */
export default function BackLink({ usual }: { usual?: Back }) {
    const back = (useLocation().state as { back?: Back } | null)?.back ?? usual;
    return back ? <Link className="ad-link ui-back" to={back.to} state={back.state}><LuArrowLeft aria-hidden /> Back to {back.label}</Link> : null;
}
