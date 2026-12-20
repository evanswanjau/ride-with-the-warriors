import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useInView, useReducedMotion } from './motion';

function Probe() {
    const reduced = useReducedMotion();
    const [ref, inView] = useInView<HTMLDivElement>();
    return <div ref={ref} data-reduced={String(reduced)} data-inview={String(inView)} />;
}

describe('motion hooks on the server', () => {
    it('assume motion allowed and the element in view', () => {
        expect(renderToStaticMarkup(<Probe />)).toBe('<div data-reduced="false" data-inview="true"></div>');
    });
});
