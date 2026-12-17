import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./motion', () => ({ useReducedMotion: () => true, useInView: () => [{ current: null }, true] }));

describe('RouteLine under reduce-motion', () => {
    it('keeps the dot still without the caller having to say so', async () => {
        const { RouteLine } = await import('./Route');
        const m = renderToStaticMarkup(<RouteLine d="M0 0 L10 10" viewBox="0 0 10 10" dot={{ dur: '11s' }} />);
        expect(m).toContain('k-route-dot');
        expect(m).not.toContain('animateMotion');
    });
});
