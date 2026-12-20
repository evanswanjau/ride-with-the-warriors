/** Pieces the Home hero and the page tops share. */
import { Fragment } from 'react';

export const RankStripes = () => (
    <svg width="54" height="50" viewBox="0 0 54 50" aria-hidden="true" className="h27-rank">
        {[4, 20, 36].map((y) => <path key={y} d={`M4 ${y + 10} L27 ${y} L50 ${y + 10}`} />)}
    </svg>
);

/** The yellow strip under a hero: short facts, striped at both ends. */
export const Tape = ({ items }: { items: string[] }) => (
    <div className="h27-tape">
        {items.map((s, i) => (
            <Fragment key={s}>
                {i > 0 && <span aria-hidden="true" className="h27-slash">///</span>}
                <span>{s}</span>
            </Fragment>
        ))}
    </div>
);
