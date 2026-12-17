import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ErrorNote, SelectField, TextField } from './Field';
import { CheckRow, OptionCard } from './OptionCard';

const noop = () => {};

describe('TextField', () => {
    it('ties label to input and shows the helper', () => {
        const m = renderToStaticMarkup(<TextField label="Phone" value="" onChange={noop} helper="Their bib goes to this number." />);
        const forId = m.match(/<label[^>]*for="([^"]+)"/)?.[1];
        expect(forId).toBeTruthy();
        expect(m).toContain(`<input id="${forId}"`);
        expect(m).toContain('Their bib goes to this number.');
        expect(m).not.toContain('aria-invalid');
    });

    it('an error replaces the helper and is announced with the input', () => {
        const m = renderToStaticMarkup(
            <TextField label="ID" value="12-34" onChange={noop} helper="Helper" error="Enter 4 to 10 digits." />,
        );
        expect(m).toContain('aria-invalid="true"');
        const describedBy = m.match(/aria-describedby="([^"]+)"/)?.[1];
        expect(m).toMatch(new RegExp(`id="${describedBy}"[^>]*>Enter 4 to 10 digits\\.<`));
        expect(m).toContain('k-field--err');
        expect(m).not.toContain('Helper');
    });
});

describe('SelectField and ErrorNote', () => {
    it('SelectField lists the options after the placeholder', () => {
        const m = renderToStaticMarkup(
            <SelectField label="Size" value="" onChange={noop} options={[['m', 'Medium'], ['l', 'Large']]} />,
        );
        expect(m).toMatch(/<option value=""[^>]*>Choose<\/option><option value="m">Medium<\/option>/);
        expect(m).toContain('k-input');
    });

    it('ErrorNote renders nothing when empty, an alert otherwise', () => {
        expect(renderToStaticMarkup(<ErrorNote message="" />)).toBe('');
        expect(renderToStaticMarkup(<ErrorNote message="Try again." />)).toContain('role="alert"');
    });
});

describe('OptionCard and CheckRow', () => {
    it('checked option card is marked on and its input checked', () => {
        const m = renderToStaticMarkup(
            <OptionCard name="circuit" value="recon" checked onChange={noop} title="Recon Circuit">60 km</OptionCard>,
        );
        expect(m).toContain('k-opt--on');
        expect(m).toMatch(/<input[^>]*type="radio"[^>]*checked=""/);
    });

    it('can be a checkbox', () => {
        const m = renderToStaticMarkup(
            <OptionCard name="r" value="1" checked={false} onChange={noop} title="Otieno" type="checkbox" />,
        );
        expect(m).toContain('type="checkbox"');
        expect(m).not.toContain('k-opt--on');
    });

    it('CheckRow is a label around a checkbox', () => {
        const m = renderToStaticMarkup(<CheckRow checked={false} onChange={noop}>Military entry</CheckRow>);
        expect(m).toMatch(/^<label class="k-check"><input type="checkbox"/);
    });
});
