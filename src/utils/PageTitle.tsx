import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useCurrentEvent } from '../hooks/useCurrentEvent';
import { OG_IMAGE, pageMeta } from './seo';

/** The <meta> or <link> found by `selector`, made from `attrs` when index.html has none. */
function headTag(selector: string, tag: 'meta' | 'link', attrs: Record<string, string>): HTMLElement {
    let el = document.head.querySelector<HTMLElement>(selector);
    if (!el) {
        el = document.createElement(tag);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        document.head.appendChild(el);
    }
    return el;
}

const setMeta = (key: 'name' | 'property', id: string, content: string) =>
    headTag(`meta[${key}="${id}"]`, 'meta', { [key]: id }).setAttribute('content', content);

/**
 * Keeps the one set of head tags from index.html in step with the page: title, description,
 * link preview, canonical and robots (see seo.ts). Renders nothing.
 */
const PageTitle = () => {
    const path = useLocation().pathname;
    const { event } = useCurrentEvent();
    const meta = pageMeta(path, event?.year ?? null);

    useEffect(() => {
        document.title = meta.title;
        setMeta('name', 'description', meta.description);
        setMeta('property', 'og:title', meta.title);
        setMeta('property', 'og:description', meta.description);
        setMeta('property', 'og:site_name', meta.siteName);
        setMeta('property', 'og:image', OG_IMAGE.url);
        setMeta('name', 'twitter:title', meta.title);
        setMeta('name', 'twitter:description', meta.description);

        const canonical = document.head.querySelector('link[rel="canonical"]');
        const ogUrl = document.head.querySelector('meta[property="og:url"]');
        if (meta.canonical) {
            headTag('link[rel="canonical"]', 'link', { rel: 'canonical' }).setAttribute('href', meta.canonical);
            setMeta('property', 'og:url', meta.canonical);
        } else {
            canonical?.remove();
            ogUrl?.remove();
        }

        const robots = document.head.querySelector('meta[name="robots"]');
        if (meta.noindex) setMeta('name', 'robots', 'noindex, nofollow');
        else robots?.remove();
    }, [meta.title, meta.description, meta.siteName, meta.canonical, meta.noindex]);

    return null;
};

export default PageTitle;
