import { Card } from './Card';

/**
 * The rider's number as a small tag. Bibs are given when payment lands, so before that
 * (number null) the tag is empty and dashed: "Bib after payment".
 */
export function BibTag({ number, caption }: { number: string | null; caption?: string }) {
    if (number === null) {
        return (
            <span className="k-bib k-bib--none">
                <b>- - - -</b>
                <span>Bib after payment</span>
            </span>
        );
    }
    return (
        <span className="k-bib">
            <b>{number}</b>
            {caption && <span>{caption}</span>}
        </span>
    );
}

/** The large bib: a card with the punched hole, tilted, for the finish screen and the register band. */
export function BibCard({ number, top = 'RWTW 27 · RIDER', caption, tilt = 4, size = 'lg' }: {
    number: string;
    top?: string;
    caption: string;
    tilt?: number;
    size?: 'md' | 'lg';
}) {
    return (
        <Card hole className={`k-bibcard k-bibcard--${size}`} style={{ transform: `rotate(${tilt}deg)` }}>
            <span className="k-bibcard__top">{top}</span>
            <span className="k-bibcard__num">{number}</span>
            <span className="k-bibcard__cap">{caption}</span>
        </Card>
    );
}
