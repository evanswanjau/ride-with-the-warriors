import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
    const mq = window.matchMedia(QUERY);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
}

/**
 * True when the device asks for less motion. CSS handles most motion; this is for motion
 * CSS cannot stop, such as SVG <animateMotion>. False on the server.
 */
export function useReducedMotion(): boolean {
    return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);
}

/**
 * Whether the element is on screen or within 200px of it. Looping animations pause when
 * it is not (kit.css: [data-offscreen]). True when IntersectionObserver is missing.
 */
export function useInView<T extends Element>(): [RefObject<T | null>, boolean] {
    const ref = useRef<T | null>(null);
    const [inView, setInView] = useState(true);
    useEffect(() => {
        const el = ref.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '200px' });
        io.observe(el);
        return () => io.disconnect();
    }, []);
    return [ref, inView];
}
