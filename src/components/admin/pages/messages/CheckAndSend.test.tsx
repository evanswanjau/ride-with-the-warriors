import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
// config.ts reads window.location when it is imported.
vi.hoisted(() => { Object.assign(globalThis, { window: { location: { origin: 'http://test' } } }); });

import type { MessagePreview } from '../../../../adminTypes';
import CheckAndSend from './CheckAndSend';

const preview: MessagePreview = {
    recipientsCount: 1, smsCount: 0, emailCount: 1, chosenCount: 1, repeatedCount: 0, unreachableCount: 0, unreachable: [], noNumberCount: 0, check: 'c', sendId: 's',
    sampleRecipients: [{ id: 'email-0', name: 'jane@example.com', phone: null, email: 'jane@example.com', subject: 'Hi', compiledMessage: 'Hello' }],
};

describe('the people in a preview', () => {
    it('are never called "Everyone": that is a group', () => {
        const html = renderToStaticMarkup(<CheckAndSend group="typed" year={2027} state={null} preview={preview} stale={false} busy={false} error={null} onPreview={() => undefined} onSend={() => undefined} sent={null} />);
        expect(html).toContain('<h3>All of them</h3>');
        expect(html).not.toContain('Everyone');
    });
});
