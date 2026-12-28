/** A person's or team's initials in a circle; the name is always written beside it. */
export default function Avatar({ name }: { name?: string | null }) {
    const words = (name ?? '').split(' ').filter(w => /^\p{L}/u.test(w));
    return <span className="ad-avatar" aria-hidden>{(words[0]?.[0] ?? '') + (words.length > 1 ? words.at(-1)![0] : '')}</span>;
}
