/** A rider's bib, in the colours it is printed in (the category's colour, from Pricing). */
export default function Bib({ number, color, large }: { number?: string | null; color?: string; large?: boolean }) {
    if (!number) return <span className={`ad-bib ad-bib--none${large ? ' ad-bib--large' : ''}`}>No bib</span>;
    return <span className={`ad-bib${large ? ' ad-bib--large' : ''}`} style={{ borderColor: color }}>{number}</span>;
}
