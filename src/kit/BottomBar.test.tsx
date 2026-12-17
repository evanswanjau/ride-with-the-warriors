import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BottomBar } from './BottomBar';

describe('BottomBar', () => {
    it('keeps a long summary in its own truncating box and the total apart', () => {
        const m = renderToStaticMarkup(
            <BottomBar
                summary="Lang'ata Wheelers Racing Club and Friends · Recon"
                total="KES 120,000"
                action={<button type="button">Pay KES 120,000</button>}
                back={<a href="#back">Back</a>}
            />,
        );
        expect(m).toMatch(/class="k-bar__summary">Lang&#x27;ata Wheelers Racing Club and Friends · Recon</);
        expect(m).toContain('class="k-bar__total">KES 120,000<');
        expect(m.indexOf('Pay KES')).toBeLessThan(m.indexOf('>Back<'));
    });

    it('leaves the total out when there is none', () => {
        const m = renderToStaticMarkup(<BottomBar summary="Recon · 60 KM" action={<button type="button">Continue</button>} />);
        expect(m).not.toContain('k-bar__total');
    });
});
