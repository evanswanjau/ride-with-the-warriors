/**
 * The top of every 2027 page but Home: a shorter Home hero. Photo on the right (on top on
 * phones) fading into dark green. The menu sits on it, so a page must start with this.
 * `aside` is a card beside the title, for the pages that are only a form or a date.
 */
import type { ReactNode } from 'react';
import { highlightImgProps, type Highlight } from '../../data/highlights';
import { Headline } from '../../kit';
import { RankStripes, Tape } from './parts';
import '../home27/hero.css';
import '../home27/home27.css';
import './page27.css';

const PageHero = ({ photo, position = '50% 30%', eyebrow, title, lead, tape, aside }: {
    photo: Highlight;
    position?: string;
    eyebrow: string;
    title: ReactNode;
    lead?: ReactNode;
    tape?: (string | null | false)[];
    aside?: ReactNode;
}) => {
    const facts = (tape ?? []).filter((s): s is string => !!s);
    return (
        <section className={`k-root k-dark p27-hero ${aside ? 'p27-hero--aside' : ''}`}>
            <div className="p27-photo">
                <img {...highlightImgProps(photo, '(min-width: 1024px) 70vw, 100vw')} style={{ objectPosition: position }} fetchPriority="high" />
            </div>
            <div className="p27-hero__in">
                <div className="p27-hero__text">
                    <div className="h27-eye"><RankStripes /><p>{eyebrow}</p></div>
                    <Headline as="h1" size="hero">{title}</Headline>
                    {lead && <p className="p27-lead">{lead}</p>}
                </div>
                {aside && <div className="p27-aside">{aside}</div>}
            </div>
            {facts.length > 0 && <Tape items={facts} />}
        </section>
    );
};

export default PageHero;
