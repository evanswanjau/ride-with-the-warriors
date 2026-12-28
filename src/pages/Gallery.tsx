/** Ride photos: a cover for every album, year by year; one album at a time, with a full-screen viewer. */
import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PAST27 } from '../data/highlights';
import { Em, Headline, Section, TagButton, TextLink } from '../kit';
import { Register } from './home27/Sections';
import PageHero from './page27/PageHero';
import './page27/gallery27.css';
import { publicApi, type HostedPhoto } from '../publicApi';
// Snapshot of the Cloudinary-hosted albums, so the gallery works even when the
// API has no gallery endpoint. The API list (when available) replaces it.
import hostedManifest from '../assets/gallery-hosted.json';

/* ─── Data ────────────────────────────────────────────────────────────────── */
interface GalleryImage {
    publicId: string; url: string; thumb: string; thumbSrcSet: string; title: string;
    year: number; album: string; albumSlug: string;
}

/** Sized, auto-format Cloudinary delivery URL. */
const cloudinaryUrl = (cloud: string, publicId: string, width: number) =>
    `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_auto,c_limit,w_${width}/${publicId}`;
/** Square thumbnail: edge-to-edge tiles, sized for 3 (phone), 4 (tablet) or 6 (desktop) per row. */
const squareUrl = (cloud: string, publicId: string, width: number) =>
    `https://res.cloudinary.com/${cloud}/image/upload/f_auto,q_auto,c_fill,g_auto,ar_1:1,w_${width}/${publicId}`;

/** Thumbnail widths; the browser picks one from THUMB_SIZES (3, 4 or 6 columns). */
const THUMB_WIDTHS = [240, 400, 600];
const THUMB_SIZES = '(min-width: 1024px) 190px, (min-width: 640px) 25vw, 33vw';
/** Album covers: 2 (phone) or 3 (desktop) per row. */
const coverUrl = ({ thumb, publicId }: GalleryImage, width: number) => thumb
    .replace('ar_1:1,w_400', `ar_4:3,w_${width}`)
    // This set carries a white frame and the photographer's logo: trim them off the cover.
    .replace('/upload/', publicId.includes('/rwtw-2026-') ? '/upload/c_crop,x_0.15,y_0.02,w_0.84,h_0.96/' : '/upload/');
const COVER_WIDTHS = [400, 800];
const COVER_SIZES = '(min-width: 1024px) 400px, 50vw';
/** Photos shown at first, and per "load more". */
const PAGE_SIZE = 60;

const albumSlug = (album: string) => album.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * How the albums show, by the slug of their stored name, in the order the day unfolded.
 * An album not listed keeps its stored name and first photo, and goes after these.
 */
const ALBUMS: { slug: string; name: string; cover: string; year?: number }[] = [
    // Stored under 2025, but it launched the 2026 ride: the date is on the banner in the photos.
    { slug: 'registration-drive-launch', name: 'Registration launch', cover: 'whatsapp-image-2026-05-18-at-14-40-57-2', year: 2026 },
    { slug: 'pre-race-registration', name: 'Before the start', cover: 'dsc-9040' },
    { slug: 'setup-vendors', name: 'The venue', cover: '2f0a4242' },
    { slug: 'circuit-races', name: 'Start line and road', cover: 'dsc-9477' },
    { slug: 'podium-medals', name: 'Finish line and medals', cover: 'dsc-9619' },
    { slug: 'race-day', name: 'Festival and parachute jump', cover: 'rwtw-2026-040' },
    { slug: 'prize-giving', name: 'Prize giving', cover: 'img-9175' },
    { slug: 'ride-with-the-warriors-2025', name: 'Ride day', cover: 'whatsapp-image-2026-01-28-at-10-38-51' },
];
const albumRank = (slug: string) => { const i = ALBUMS.findIndex(a => a.slug === slug); return i === -1 ? ALBUMS.length : i; };

const toGalleryImages = (cloud: string, photos: HostedPhoto[]): GalleryImage[] => photos.map(p => {
    const slug = albumSlug(p.album);
    const shown = ALBUMS.find(a => a.slug === slug);
    const album = shown?.name ?? p.album;
    return {
        publicId: p.publicId,
        url: cloudinaryUrl(cloud, p.publicId, 1600),
        thumb: squareUrl(cloud, p.publicId, 400),
        thumbSrcSet: THUMB_WIDTHS.map(w => `${squareUrl(cloud, p.publicId, w)} ${w}w`).join(', '),
        title: p.caption || album,
        year: shown?.year ?? p.eventYear,
        album,
        albumSlug: slug,
    };
});

/* ─── Lightbox ────────────────────────────────────────────────────────────── */
interface LightboxProps {
    images: GalleryImage[];
    index: number | null;
    onClose: () => void;
    onPrev: () => void;
    onNext: () => void;
}
const SWIPE_PX = 50;

const Lightbox = ({ images, index, onClose, onPrev, onNext }: LightboxProps) => {
    const touchStart = useRef<{ x: number; y: number } | null>(null);
    const open = index !== null;

    // Keyboard works wherever focus is while the lightbox is open.
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'ArrowLeft') onPrev();
            else if (e.key === 'ArrowRight') onNext();
            else if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onPrev, onNext, onClose]);

    if (index === null || !images[index]) return null;
    const img = images[index];
    const next = images[(index + 1) % images.length];

    return (
        <div
            className="k-root lightbox-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Photo viewer"
            data-testid="lightbox"
            onClick={onClose}
            onTouchStart={(e) => { const t = e.touches[0]; touchStart.current = { x: t.clientX, y: t.clientY }; }}
            onTouchEnd={(e) => {
                const s = touchStart.current; touchStart.current = null;
                if (!s) return;
                const t = e.changedTouches[0];
                const dx = t.clientX - s.x, dy = t.clientY - s.y;
                if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? onNext : onPrev)();
            }}
        >
            <button className="lightbox-close" aria-label="Close" onClick={onClose}>✕</button>
            <button className="lightbox-arrow lightbox-prev" aria-label="Previous photo" onClick={(e) => { e.stopPropagation(); onPrev(); }}>‹</button>
            <div className="lightbox-inner" onClick={(e) => e.stopPropagation()}>
                <img src={img.url} alt={img.title} className="lightbox-img" data-testid="lightbox-img" />
                <div className="lightbox-caption">
                    <div>
                        <strong>{img.title}</strong>
                        <span>RWTW {img.year}{img.title !== img.album && ` · ${img.album}`}</span>
                    </div>
                    <span data-testid="lightbox-counter">{index + 1} / {images.length}</span>
                </div>
            </div>
            <button className="lightbox-arrow lightbox-next" aria-label="Next photo" onClick={(e) => { e.stopPropagation(); onNext(); }}>›</button>
            {/* Warm the next photo so swiping feels instant. */}
            <img src={next.url} alt="" aria-hidden="true" style={{ display: 'none' }} />
        </div>
    );
};

/* ─── Gallery ─────────────────────────────────────────────────────────────── */
interface Album { year: number; slug: string; name: string; cover: GalleryImage; images: GalleryImage[] }

const photos = (n: number) => `${n.toLocaleString('en-US')} photo${n === 1 ? '' : 's'}`;
const albumPath = (a: Album) => `/gallery?year=${a.year}&album=${a.slug}`;

/** Every album, newest year first, in the order the day unfolded. */
function groupAlbums(images: GalleryImage[]): Album[] {
    const byKey = new Map<string, Album>();
    for (const img of images) {
        const key = `${img.year}/${img.albumSlug}`;
        const a = byKey.get(key);
        if (a) a.images.push(img);
        else byKey.set(key, { year: img.year, slug: img.albumSlug, name: img.album, cover: img, images: [img] });
    }
    for (const a of byKey.values()) {
        const cover = ALBUMS.find(x => x.slug === a.slug)?.cover;
        a.cover = a.images.find(i => i.publicId.endsWith(`/${cover}`)) ?? a.cover;
    }
    return [...byKey.values()].sort((a, b) => b.year - a.year || albumRank(a.slug) - albumRank(b.slug) || a.name.localeCompare(b.name));
}

const AlbumCard = ({ album }: { album: Album }) => (
    <Link to={albumPath(album)} className="gallery-album" data-testid={`album-${album.slug}`}>
        <img
            src={coverUrl(album.cover, 400)} srcSet={COVER_WIDTHS.map(w => `${coverUrl(album.cover, w)} ${w}w`).join(', ')} sizes={COVER_SIZES}
            alt="" width={400} height={300} loading="lazy" decoding="async"
        />
        <strong>{album.name}</strong>
        <span>{photos(album.images.length)}</span>
    </Link>
);

/** One album: its photos, then the next album. */
const AlbumView = ({ album, next }: { album: Album; next: Album | null }) => {
    const [shown, setShown] = useState(PAGE_SIZE);
    const [open, setOpen] = useState<number | null>(null);
    const { images } = album;
    const left = images.length - shown;

    // An album opens on its photos, not on the page top again.
    const top = useRef<HTMLElement>(null);
    useEffect(() => { top.current?.scrollIntoView({ behavior: 'instant' }); }, []);

    const step = (by: number) => setOpen(i => (i === null ? i : (i + by + images.length) % images.length));

    return (
        <>
            <section ref={top} className="gallery-section" aria-label={`${album.name}, ${album.year}`} data-testid={`section-${album.slug}`}>
                <div className="k-wrap">
                    <TextLink to="/gallery">All albums</TextLink>
                    <div className="gallery-section-head">
                        <Headline size="section">{album.name}</Headline>
                        <span>{album.year} · {photos(images.length)}</span>
                    </div>
                    <div className="gallery-grid" data-testid="gallery-grid">
                        {images.slice(0, shown).map((img, i) => (
                            <button key={img.url} type="button" className="gallery-item" onClick={() => setOpen(i)} aria-label={`Open ${img.title}`}>
                                <img src={img.thumb} srcSet={img.thumbSrcSet} sizes={THUMB_SIZES} alt={img.title} loading="lazy" decoding="async" data-testid="gallery-thumb" />
                            </button>
                        ))}
                    </div>
                    <div className="gallery-after">
                        {left > 0 && <TagButton data-testid="load-more" onClick={() => setShown(n => n + PAGE_SIZE)}>Load more ({left.toLocaleString('en-US')} left)</TagButton>}
                        {next && <TextLink to={albumPath(next)}>Next album: {next.name}</TextLink>}
                    </div>
                </div>
            </section>
            <Lightbox images={images} index={open} onClose={() => setOpen(null)} onPrev={() => step(-1)} onNext={() => step(1)} />
        </>
    );
};

const Gallery = () => {
    const [params] = useSearchParams();
    const [hostedImages, setHostedImages] = useState<GalleryImage[]>(
        () => toGalleryImages(hostedManifest.cloudName, hostedManifest.photos),
    );

    // Photos hosted on Cloudinary. Prefer the live API list when the server
    // provides one; otherwise keep the bundled snapshot.
    useEffect(() => {
        let cancelled = false;
        publicApi.gallery()
            .then(data => {
                if (cancelled || !data.cloudName || !data.photos?.length) return;
                setHostedImages(toGalleryImages(data.cloudName, data.photos));
            })
            .catch(() => { /* no gallery API: keep the bundled snapshot */ });
        return () => { cancelled = true; };
    }, []);

    const albums = useMemo(() => groupAlbums(hostedImages), [hostedImages]);
    const years = [...new Set(albums.map(a => a.year))];
    // ?year=&album= opens one album, so it can be shared and the Back button works.
    const slug = params.get('album');
    const inYear = albums.findIndex(a => a.slug === slug && a.year === Number(params.get('year')));
    const at = inYear >= 0 ? inYear : albums.findIndex(a => a.slug === slug);
    const album = albums[at];

    return (
        <>
            <PageHero
                photo={PAST27.gallery}
                position="50% 30%"
                eyebrow="Past rides"
                title={<>Ride <Em>photos</Em></>}
                lead="Pick an album, then tap a photo to see it full size."
                tape={[years.length > 0 && `${years.at(-1)} to ${years[0]}`, hostedImages.length > 0 && photos(hostedImages.length)]}
            />
            <div className="k-root h27-page">
                {album ? <AlbumView key={`${album.year}/${album.slug}`} album={album} next={albums[at + 1] ?? null} /> : years.map((y, n) => {
                    const ofYear = albums.filter(a => a.year === y);
                    return (
                        <section key={y} className={`gallery-section ${n % 2 ? 'k-dark' : ''}`} aria-label={`${y} ride`} data-testid={`year-${y}`}>
                            <div className="k-wrap">
                                <div className="gallery-section-head">
                                    <Headline size="section">{y}</Headline>
                                    <span>{ofYear.length} album{ofYear.length === 1 ? '' : 's'} · {photos(ofYear.reduce((sum, a) => sum + a.images.length, 0))}</span>
                                </div>
                                <div className="gallery-albums">{ofYear.map(a => <AlbumCard key={a.slug} album={a} />)}</div>
                            </div>
                        </section>
                    );
                })}
                {albums.length === 0 && <Section label="Photos"><div className="k-wrap"><Headline size="card">No photos yet</Headline></div></Section>}
                <Register />
            </div>
        </>
    );
};

export default Gallery;
