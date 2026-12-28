/**
 * The page frames of registration and payment, 2027: a low dark green top, then a pale page.
 *   Top27     the dark top, under the site menu (or with only the emblem when `bare`)
 *   Frame27   a whole page without the menu: payment, the pay link, notes about an entry
 *   Finish27  "You're in": the big dark page with a photo and the number won
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import logoWhite from '../assets/logos/web/logo_white.webp';
import { PAGES27 } from '../data/highlights';
import { Headline } from '../kit';
import PageHero from '../pages/page27/PageHero';
import { RankStripes } from '../pages/page27/parts';
import '../components/layout/site27.css';
import './register27.css';

const Brand = () => (
    <Link to="/" className="s27-brand">
        <img src={logoWhite} alt="Airborne Fraternity emblem" width={50} height={51} />
        <span>Ride With<br />The Warriors</span>
    </Link>
);

interface TopText { eyebrow: string; title: ReactNode; lead?: ReactNode }

export const Top27 = ({ eyebrow, title, lead, bare, children }: TopText & { bare?: boolean; children?: ReactNode }) => (
    <header className={`k-dark r27-top ${bare ? 'r27-top--bare' : ''}`}>
        <div className="r27-in">
            {bare && <Brand />}
            <div className="r27-top__text">
                <div className="h27-eye"><RankStripes /><p>{eyebrow}</p></div>
                <Headline as="h1" size="section">{title}</Headline>
                {lead && <div className="r27-lead">{lead}</div>}
            </div>
            {children}
        </div>
    </header>
);

export const Frame27 = ({ children, ...top }: TopText & { children: ReactNode }) => (
    <main className="k-root r27 r27-narrow" style={{ minHeight: '100svh' }}>
        <Top27 bare {...top} />
        <div className="r27-body"><div className="r27-in">{children}</div></div>
    </main>
);

export const Finish27 = ({ tape, aside, children, ...top }: TopText & {
    tape?: (string | null)[]; aside: ReactNode; children?: ReactNode;
}) => (
    <main className="k-root r27 r27-narrow r27-finish">
        <Brand />
        <PageHero
            photo={PAGES27.medal} position="50% 25%" {...top} tape={tape}
            aside={<div className="r27-bib">{aside}</div>}
        />
        {children && <div className="r27-body"><div className="r27-in">{children}</div></div>}
    </main>
);
