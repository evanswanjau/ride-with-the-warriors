/** One fixed colour per circuit, everywhere in the admin. The colours themselves are in admin.css, for light and dark. */
const CIRCUITS = ['blitz', 'recon', 'corporate', 'family'];

/** Takes the id ("blitz") or the title ("Blitz Circuit"). */
export function circuitColour(circuit: string | null | undefined): string {
    const name = (circuit ?? '').trim().split(' ')[0].toLowerCase();
    return CIRCUITS.includes(name) ? `var(--ad-${name})` : 'var(--ad-quiet)';
}
