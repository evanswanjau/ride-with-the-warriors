import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BibCard, BibTag } from './Bib';
import { LiveTag } from './LiveTag';
import { WaitDot } from './WaitDot';

describe('BibTag', () => {
    it('shows the number and caption', () => {
        const m = renderToStaticMarkup(<BibTag number="5427" caption="Your bib" />);
        expect(m).toContain('>5427<');
        expect(m).toContain('>Your bib<');
        expect(m).not.toContain('k-bib--none');
    });

    it('before payment shows the empty tag', () => {
        const m = renderToStaticMarkup(<BibTag number={null} caption="ignored" />);
        expect(m).toContain('k-bib--none');
        expect(m).toContain('>- - - -<');
        expect(m).toContain('>Bib after payment<');
    });
});

describe('BibCard', () => {
    it('is a holed card, tilted', () => {
        const m = renderToStaticMarkup(<BibCard number="5427" caption="RECON · 60 KM" tilt={-3} />);
        expect(m).toContain('k-card--hole');
        expect(m).toContain('transform:rotate(-3deg)');
        expect(m).toContain('>RWTW 27 · RIDER<');
        expect(m).toContain('>5427<');
    });

    it('tilts 4 degrees by default', () => {
        expect(renderToStaticMarkup(<BibCard number="????" caption="YOUR BIB GOES HERE" />)).toContain('rotate(4deg)');
    });
});

describe('LiveTag and WaitDot', () => {
    it('LiveTag shows value and caption with a hidden pulsing dot', () => {
        const m = renderToStaticMarkup(<LiveTag value={26} caption="DAYS TO REGISTRATION" />);
        expect(m).toContain('k-live');
        expect(m).toContain('>26<');
        expect(m).toContain('>DAYS TO REGISTRATION<');
        expect(m).toMatch(/<i [^>]*aria-hidden="true"/);
    });

    it('WaitDot is hidden from screen readers', () => {
        expect(renderToStaticMarkup(<WaitDot />)).toBe('<span class="k-wait" aria-hidden="true"></span>');
    });
});
