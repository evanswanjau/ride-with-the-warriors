/**
 * Highlight photos for the public site: homepage hero and collage, About page
 * and circuit cards. A mix of 2025 and 2026 (both on Cloudinary) race-day
 * photos, from the client shortlist of November 2026.
 *
 * Swap a photo here and every page that shows it follows.
 */
import hosted from '../assets/site-photos.json';
import { galleryImage } from '../utils/cloudinary';

export interface Highlight {
    year: 2025 | 2026;
    src: string;
    srcSet?: string;
    alt: string;
    width?: number;
    height?: number;
}

/**
 * Crops for the 2026 Cloudinary photos, as fractions of the original.
 * Every 2026 file has a thin white frame and the photographer's logo in the
 * top-left corner, so each crop trims the frame and keeps the logo out.
 */
const CROP_TILE = 'c_crop,x_0.15,y_0.02,w_0.84,h_0.96';

/** Fractions of width/height kept by each crop, to give <img> its intrinsic size. */
const CROP_SIZE: Record<string, [number, number]> = { [CROP_TILE]: [0.84, 0.96] };

const WIDTHS = [600, 1200, 1920];

/** Cloudinary delivery URL: crop first, then size and auto-format. */
const cloudinaryHighlightUrl = (publicId: string, width: number, crop = CROP_TILE) =>
    `https://res.cloudinary.com/${hosted.cloudName}/image/upload/${crop}/f_auto,q_auto,c_limit,w_${width}/${publicId}`;

const photo2026 = (n: number, alt: string, crop = CROP_TILE): Highlight => {
    const publicId = `rwtw/2026/race-day/rwtw-2026-${String(n).padStart(3, '0')}`;
    const img = galleryImage(publicId);
    const [fw, fh] = CROP_SIZE[crop];
    return {
        year: 2026,
        src: cloudinaryHighlightUrl(publicId, 1200, crop),
        srcSet: WIDTHS.map(w => `${cloudinaryHighlightUrl(publicId, w, crop)} ${w}w`).join(', '),
        alt,
        width: Math.round(img.width * fw),
        height: Math.round(img.height * fh),
    };
};

/** A 2026 gallery photo from an album without the photographer's frame and logo: no crop. */
const photo2026Album = (path: string, alt: string): Highlight => {
    const img = galleryImage(`rwtw/2026/${path}`);
    return {
        year: 2026,
        src: cloudinaryHighlightUrl(img.publicId, 1200, 'c_limit'),
        srcSet: WIDTHS.map(w => `${cloudinaryHighlightUrl(img.publicId, w, 'c_limit')} ${w}w`).join(', '),
        alt,
        width: img.width,
        height: img.height,
    };
};

const ALBUM_2025 = 'rwtw/2025/ride-with-the-warriors-2025/';

const photo2025 = (file: string, alt: string): Highlight => {
    const img = galleryImage(ALBUM_2025 + file);
    return {
        year: 2025,
        src: cloudinaryHighlightUrl(img.publicId, 1200, 'c_limit'),
        srcSet: WIDTHS.map(w => `${cloudinaryHighlightUrl(img.publicId, w, 'c_limit')} ${w}w`).join(', '),
        alt,
        width: img.width,
        height: img.height,
    };
};

/** Homepage hero: one rider up close. */
export const HERO_HIGHLIGHT = photo2026(28, 'A finisher in a helmet and sunglasses laughing, her medal around her neck');

/** The 2027 Home page below the hero. Alt texts carry no year. */
export const HOME27 = {
    why: photo2026(31, 'A finisher in blue smiling with her medal, friends beside her'),
    day: photo2026(39, 'Riders with medals dancing in a line at the finish'),
    blitz: photo2025('0j6a9994-22-min', 'Two road riders smiling beside their bikes'),
    recon: photo2026(63, 'A smiling rider on his road bike'),
    corporate: photo2026(84, 'Riders relaxing together with their medals'),
    family: photo2025('whatsapp-image-2026-01-28-at-10-36-44', 'Children lined up on their bikes'),
    strip: [
        photo2025('whatsapp-image-2026-01-28-at-10-38-51', 'A young rider punching the air on his bike'),
        photo2026(116, 'KDF Airborne parachutists descending over the ride'),
        photo2026(17, 'Riders and families dancing in front of the main marquee'),
        photo2025('296a0113-31-min', 'Children in helmets lining up to start'),
        photo2026(18, 'Riders in race kit clapping in the crowd'),
    ],
};

/** The other 2027 public pages. Alt texts carry no year. */
export const PAGES27 = {
    paratroopers: photo2026(116, 'Two KDF Airborne paratroopers under green and white canopies'),
    together: photo2026Album('podium-medals/8c3a0264', 'Soldiers and riders posing together with their medals'),
    history: photo2025('whatsapp-image-2026-01-28-at-10-45-50', 'Three riders smiling at the start line'),
    startLine: photo2026Album('circuit-races/dsc08613', 'Riders lined up shoulder to shoulder at the start'),
    peloton: photo2026Album('circuit-races/8c3a9301', 'A group of riders rounding a bend together'),
    valley: photo2026Album('circuit-races/8c3a9244', 'Riders on a long road through the valley'),
    smiles: photo2026Album('circuit-races/dsc-9104', 'Riders smiling on their bikes at the start'),
    give: photo2026Album('podium-medals/8c3a0185', 'A soldier and two smiling riders, one showing her medal'),
    medal: photo2026Album('podium-medals/8c3a0293', 'A laughing rider with a medal beside a soldier'),
};

/** The past-ride pages and the legal pages. */
export const PAST27 = {
    gallery: photo2026Album('circuit-races/dsc-9144', 'A rider raising her arm in joy at the start'),
    recap: photo2026Album('podium-medals/dsc-9619', 'A rider crossing the finish line with his arms wide'),
    results: photo2026Album('prize-giving/img-9364', 'A cycling team on stage with its trophy'),
    raffle: photo2026Album('prize-giving/8c3a0841', 'A man with a medal celebrating with both arms up'),
    feedback: photo2026Album('podium-medals/8c3a0276', 'A smiling rider holding up her medal'),
    terms: photo2026Album('circuit-races/dsc08764', 'A rider punching the air on the open road'),
};

/** Photos for the kit page (src/kit/KitPage.tsx). */
export const HOME_COLLAGE: Highlight[] = [
    photo2026(31, 'Three finishers posing with their RWTW 2026 medals'),
    photo2025('whatsapp-image-2026-01-28-at-10-38-51', 'Young rider punching the air at the RWTW 2025 finish'),
    photo2025('296a0113-31-min', 'Kids in helmets lining up for the RWTW 2025 family ride'),
    photo2026(18, 'Riders clapping and dancing in the crowd at RWTW 2026'),
];

/** About page images. */
export const ABOUT_HIGHLIGHTS = {
    story: photo2026(39, 'Medal-wearing riders in a conga line at RWTW 2026'),
    mosaic: [
        photo2025('whatsapp-image-2026-01-28-at-10-38-30', 'Riders hugging at the RWTW 2025 finish line'),
        photo2026(84, 'Finishers relaxing in the lounge with their RWTW 2026 medals'),
        photo2025('0j6a9936-17-min', 'Parent steadying a young rider at RWTW 2025'),
    ],
    history: photo2025('whatsapp-image-2026-01-28-at-10-45-50', 'Three riders smiling at the RWTW 2025 start line'),
    fraternity: photo2026(116, 'KDF Airborne parachutists descending over RWTW 2026'),
};

export type CircuitId = 'blitz' | 'recon' | 'corporate' | 'family';

/** One photo per circuit, used on the Circuits page and in registration. */
export const CIRCUIT_HIGHLIGHTS: Record<CircuitId, Highlight> = {
    blitz: photo2025('0j6a9994-22-min', 'Two road riders smiling beside their bikes at RWTW 2025'),
    recon: photo2026(63, 'Smiling rider with his road bike at RWTW 2026'),
    corporate: photo2026(28, 'Two finishers celebrating with their RWTW 2026 medals'),
    family: photo2025('whatsapp-image-2026-01-28-at-10-36-44', 'Kids lined up on their bikes at RWTW 2025'),
};

type EntryKind = 'individual' | 'team' | 'family';

/** Registration type cards: a photo for a circuit's entry type where there is one... */
const TYPE_PHOTOS: Partial<Record<string, Highlight>> = {
    'blitz-individual': photo2025('blitz-individual', 'A rider on their own on the Blitz circuit at RWTW 2025'),
    'blitz-team': photo2025('blitz-team', 'A team riding together on the Blitz circuit at RWTW 2025'),
    'recon-individual': photo2025('recon-individual', 'A rider on their own on the Recon circuit at RWTW 2025'),
    'recon-team': photo2025('recon-team', 'A team riding together on the Recon circuit at RWTW 2025'),
    'corporate-individual': photo2025('corporate-individual', 'A rider on the Corporate Challenge at RWTW 2025'),
    'corporate-team': photo2025('corporate-team', 'A corporate team at RWTW 2025'),
};

/** ...else one per entry type, so a new circuit still shows a photo. */
const TYPE_FALLBACK: Record<EntryKind, Highlight> = {
    individual: TYPE_PHOTOS['recon-individual']!,
    team: TYPE_PHOTOS['recon-team']!,
    family: CIRCUIT_HIGHLIGHTS.family,
};

export const typeHighlight = (circuitId: string, type: EntryKind): Highlight => TYPE_PHOTOS[`${circuitId}-${type}`] ?? TYPE_FALLBACK[type];

/** Props for an <img> showing a highlight. `data-year` lets tests check the year mix. */
export const highlightImgProps = (h: Highlight, sizes = '(min-width: 1024px) 50vw, 100vw') => ({
    src: h.src,
    srcSet: h.srcSet,
    sizes: h.srcSet ? sizes : undefined,
    alt: h.alt,
    width: h.width,
    height: h.height,
    'data-year': h.year,
});
