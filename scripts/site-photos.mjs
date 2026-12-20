// Writes src/assets/site-photos.json: the few gallery photos the site pages show (highlights,
// the entry-type cards and the recap strip), so pages don't ship the whole gallery list.
// Run after changing src/data/highlights.ts:  npm run site-photos
import fs from 'node:fs';

const gallery = JSON.parse(fs.readFileSync('src/assets/gallery-hosted.json', 'utf8'));
const highlights = fs.readFileSync('src/data/highlights.ts', 'utf8');
const ALBUM_2025 = 'rwtw/2025/ride-with-the-warriors-2025/';
const RECAP = 8; // the most RecapPhotos shows

const ids = new Set([
    ...[...highlights.matchAll(/photo2026\((\d+)/g)].map(m => `rwtw/2026/race-day/rwtw-2026-${m[1].padStart(3, '0')}`),
    ...[...highlights.matchAll(/photo2026Album\('([^']+)'/g)].map(m => `rwtw/2026/${m[1]}`),
    ...[...highlights.matchAll(/photo2025\('([^']+)'/g)].map(m => ALBUM_2025 + m[1]),
    ...gallery.photos.map(p => p.publicId).filter(id => id.startsWith(ALBUM_2025) && /-(individual|team)$/.test(id)),
]);
const pick = ({ publicId, width, height }) => ({ publicId, width, height });
const photos = gallery.photos.filter(p => ids.has(p.publicId)).map(pick);
const missing = [...ids].filter(id => !photos.some(p => p.publicId === id));
if (missing.length) throw new Error(`Not in gallery-hosted.json: ${missing.join(', ')}`);

fs.writeFileSync('src/assets/site-photos.json', JSON.stringify({ cloudName: gallery.cloudName, photos, recap: gallery.photos.slice(0, RECAP).map(pick) }, null, 2) + '\n');
console.log(`site-photos.json: ${photos.length} photos, ${RECAP} recap`);
