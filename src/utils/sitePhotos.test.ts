import { describe, expect, it } from 'vitest';
import gallery from '../assets/gallery-hosted.json';
import site from '../assets/site-photos.json';
import { CIRCUIT_HIGHLIGHTS, HERO_HIGHLIGHT } from '../data/highlights';
import { galleryImage } from './cloudinary';

describe('site-photos.json', () => {
    const full = new Map(gallery.photos.map(p => [p.publicId, p]));

    it('matches the gallery (run npm run site-photos after changing it)', () => {
        for (const p of [...site.photos, ...site.recap]) {
            expect(full.get(p.publicId), p.publicId).toMatchObject({ width: p.width, height: p.height });
        }
        expect(site.recap.map(p => p.publicId)).toEqual(gallery.photos.slice(0, site.recap.length).map(p => p.publicId));
    });

    it('holds every highlight and entry-type photo', () => {
        expect(HERO_HIGHLIGHT.src).toContain('rwtw-2026-017');
        expect(Object.keys(CIRCUIT_HIGHLIGHTS)).toHaveLength(4);
        for (const c of ['blitz', 'recon', 'corporate']) for (const t of ['individual', 'team']) {
            expect(() => galleryImage(`rwtw/2025/ride-with-the-warriors-2025/${c}-${t}`)).not.toThrow();
        }
    });
});
