/** Terms and Privacy: page top, a list of contents, numbered clauses, then who to ask. */
import type { ReactNode } from 'react';
import Layout from '../../components/layout/Layout';
import { heroCta } from '../../config/cta';
import type { Highlight } from '../../data/highlights';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { Eyebrow, Headline, Section, TagLink, TextLink } from '../../kit';
import PageHero from './PageHero';
import './past27.css';

export interface Clause { number: string; id: string; title: string; body: string }

const EMAIL = 'info@airbornefraternity.org';

const LegalPage = ({ photo, position, title, lead, tape, clauses, end }: {
    photo: Highlight;
    position: string;
    title: ReactNode;
    lead: string;
    tape?: string[];
    clauses: Clause[];
    end: { eyebrow: string; title: string; text: string; other: { to: string; label: string } };
}) => {
    const cta = heroCta(useCurrentEvent());
    return (
        <Layout isFullWidth look27>
            <PageHero photo={photo} position={position} eyebrow="Legal" title={title} lead={lead} tape={tape} />
            <div className="k-root h27-page">
                <Section label="The text">
                    <div className="k-wrap p27-legal">
                        <nav aria-label="On this page" className="p27-toc">
                            <Eyebrow>On this page</Eyebrow>
                            <ol>{clauses.map((c) => <li key={c.id}><a href={`#${c.id}`}>{c.title}</a></li>)}</ol>
                        </nav>
                        <ol className="p27-clauses">
                            {clauses.map((c) => (
                                <li key={c.id} id={c.id}>
                                    <span className="terms-number">{c.number}</span>
                                    <div><h2>{c.title}</h2><p>{c.body}</p></div>
                                </li>
                            ))}
                        </ol>
                    </div>
                </Section>
                <Section tone="dark" label={end.eyebrow}>
                    <div className="k-wrap h27-split">
                        <div className="h27-stack p27-narrow">
                            <Eyebrow>{end.eyebrow}</Eyebrow>
                            <Headline size="section">{end.title}</Headline>
                            <p>{end.text}</p>
                            <p><a className="k-link" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
                        </div>
                        <div className="p27-go">
                            <TagLink to={cta.to} variant="gold">{cta.label}</TagLink>
                            <TextLink to={end.other.to}>{end.other.label}</TextLink>
                        </div>
                    </div>
                </Section>
            </div>
        </Layout>
    );
};

export default LegalPage;
