import { describe, expect, it } from 'vitest';
import { publicUrl } from './site';

describe('publicUrl', () => {
    it('puts every page under the public address', () => {
        expect(publicUrl('/')).toBe('https://airbornefraternity.com/ride-with-the-warriors/');
        expect(publicUrl('/faqs')).toBe('https://airbornefraternity.com/ride-with-the-warriors/faqs');
    });
});
