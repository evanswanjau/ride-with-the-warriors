import './KitPage.css';
/**
 * Every kit component in every state, on paper and on a dark section. Development builds
 * only (route /__kit); never in the production build. Used by e2e-perf/kit.spec.ts and for
 * comparing the kit with the approved mockups by eye.
 */
import { useState, type ReactNode } from 'react';
import { HOME_COLLAGE, type Highlight } from '../data/highlights';
import {
    BibCard, BibTag, BottomBar, Card, CheckRow, Chip, Contours, Em, ErrorNote, Eyebrow, GiantType, Headline,
    LiveTag, MapTag, MiniRoute, OptionCard, Photo, PhotoStrip, PictureSlot, Pin, RouteLine, RouteProgress,
    Section, SelectField, TagButton, TagLink, TextField, TextLink, WaitDot, useReducedMotion,
} from './index';

const EDGE = 'M90 0 C 20 150, 180 280, 90 420 S 0 640, 80 760';
const BLITZ = 'M10 44 L44 34 L70 40 L104 16 L138 26 L172 8 L210 18';
const MISSING: Highlight = { year: 2026, src: '/missing.jpg', alt: 'A photo that failed to load', width: 800, height: 1000 };

function Demo({ name, children }: { name: string; children: ReactNode }) {
    return (
        <div className="k-demo">
            <p className="k-demo__name">{name}</p>
            <div className="k-demo__body">{children}</div>
        </div>
    );
}

export default function KitPage() {
    const reduced = useReducedMotion();
    const [circuit, setCircuit] = useState('recon');
    const [military, setMilitary] = useState(false);
    const [phone, setPhone] = useState('0712 345 678');
    const [size, setSize] = useState('');

    return (
        <div className="k-root">
            <main>
                <Section>
                    <div className="k-wrap k-demo-grid">
                        <Eyebrow>Development only</Eyebrow>
                        <Headline as="h1" size="hero">The Route <Em>kit</Em></Headline>
                        <p>Every component in every state. Compare with docs/redesign-2027/mockups/preview/shots.</p>

                        <Demo name="Dog-tag button: main, pressed, small, outline, waiting, disabled, full">
                            <div className="k-demo-row">
                                <TagButton>Register for 9 May</TagButton>
                                <TagButton data-pressed="">Pressed</TagButton>
                                <TagButton small>Register</TagButton>
                                <TagButton variant="outline">Read the story</TagButton>
                                <TagButton waiting>Waiting for your PIN</TagButton>
                                <TagButton disabled>Try again in 4:32</TagButton>
                            </div>
                            <TagButton full>Pay KES 9,000</TagButton>
                        </Demo>

                        <Demo name="Links: tag link and text link">
                            <div className="k-demo-row">
                                <TagLink to="/__kit" variant="outline" small>Menu</TagLink>
                                <TextLink to="/__kit">See the routes</TextLink>
                            </div>
                        </Demo>

                        <Demo name="Card: plain, with photo, with edge; chip; picture placeholder">
                            <div className="k-demo-cards">
                                <Card>
                                    <Eyebrow>Not riding?</Eyebrow>
                                    <Headline size="card">Give to the cause</Headline>
                                    <p>Back the 2027 ride and its theme: supporting soldiers' mental health.</p>
                                </Card>
                                <Card as="article" photo={<Photo photo={HOME_COLLAGE[0]} ratio="16 / 9" />}>
                                    <div><span className="k-demo-num">60</span> <span className="k-mono">KM</span></div>
                                    <MiniRoute d={BLITZ} label="Route line for the Recon Circuit" />
                                    <h3 className="k-demo-title">Recon Circuit</h3>
                                    <div><Chip>Competitive</Chip></div>
                                </Card>
                                <Card edge>
                                    <Eyebrow>Ride day</Eyebrow>
                                    <Headline size="card">Sunday 9 May 2027</Headline>
                                </Card>
                                <PictureSlot label="Partner logo" ratio="3 / 1" />
                            </div>
                        </Demo>

                        <Demo name="Option cards (radio), checkbox row">
                            <div role="radiogroup" aria-label="Circuit" className="k-demo-stack">
                                <OptionCard name="circuit" value="blitz" checked={circuit === 'blitz'} onChange={setCircuit} title="Blitz Circuit">
                                    Competitive. Trained riders chasing a time.
                                </OptionCard>
                                <OptionCard name="circuit" value="recon" checked={circuit === 'recon'} onChange={setCircuit} title="Recon Circuit">
                                    Competitive. Regular riders ready to push.
                                </OptionCard>
                            </div>
                            <CheckRow checked={military} onChange={setMilitary}>
                                <strong>This is a military entry.</strong> Serving or retired.
                            </CheckRow>
                        </Demo>

                        <Demo name="Inputs: normal with helper, error, select; form error">
                            <div className="k-demo-stack">
                                <TextField label="Phone" type="tel" value={phone} onChange={setPhone} helper="Their bib and ride details go to this number." />
                                <TextField
                                    label="National ID or passport number" value="12-34" onChange={() => {}}
                                    error="Enter 4 to 10 digits, or a passport number of 6 to 12 letters and digits."
                                />
                                <SelectField label="T-shirt size" value={size} onChange={setSize} options={[['m', 'Medium'], ['l', 'Large']]} />
                                <ErrorNote message="The payment did not go through. Nothing was taken from your account." />
                            </div>
                        </Demo>

                        <Demo name="Bib: small, empty, large; live tag; wait dot">
                            <div className="k-demo-row">
                                <BibTag number="5427" caption="Your bib" />
                                <BibTag number={null} />
                                <LiveTag value={54} caption="DAYS TO REGISTRATION · 2,000 PLACES" />
                                <span className="k-demo-row"><WaitDot /> <strong>Check your phone.</strong></span>
                            </div>
                            <BibCard number="5427" caption="RECON · 60 KM" tilt={-3} size="md" />
                        </Demo>

                        <Demo name="Progress, steps 1 to 4">
                            <div className="k-demo-stack k-demo-narrow">
                                <RouteProgress step={1} />
                                <RouteProgress step={2} />
                                <RouteProgress step={3} />
                                <RouteProgress step={4} />
                            </div>
                        </Demo>

                        <Demo name="Route line with pins, map tags and the rider dot">
                            <div className="k-demo-route">
                                <RouteLine d={EDGE} viewBox="0 0 760 760" draw dot={{ dur: '11s' }} reduced={reduced}>
                                    <Pin x={97} y={214} />
                                    <MapTag x={97} y={214} top="60 KM" bottom="Enkang Sidai" />
                                    <Pin x={90} y={420} />
                                    <MapTag x={90} y={420} top="30 KM" bottom="Kimuka" />
                                    <Pin x={80} y={740} finish />
                                    <MapTag x={80} y={740} top="START" />
                                </RouteLine>
                            </div>
                        </Demo>

                        <Demo name="Photo that fails to load keeps its frame">
                            <div className="k-demo-narrow" data-testid="missing-photo">
                                <Photo photo={MISSING} ratio="4 / 5" radius="card" />
                            </div>
                        </Demo>
                    </div>
                </Section>

                <Section tone="dark">
                    <GiantType text="120 · 60 · 30 · 5 · " seconds={70} className="k-demo-tape" />
                    <div className="k-wrap k-demo-grid">
                        <Eyebrow>2,000 places</Eyebrow>
                        <Headline size="section">Your number is <Em>waiting</Em></Headline>
                        <div className="k-demo-row">
                            <TagButton variant="gold">Register for 9 May</TagButton>
                            <TagButton variant="outline">Buy a ticket</TagButton>
                            <TextLink to="/__kit">Add to calendar</TextLink>
                        </div>
                        <div className="k-demo-cards">
                            <Card><p>A card on a dark section: paper border, yellow edge.</p></Card>
                            <BibCard number="????" caption="YOUR BIB GOES HERE" />
                        </div>
                    </div>
                </Section>

                <Section className="k-demo-contours">
                    <Contours lines={6} step={60} />
                    <GiantType text="The warrior within · " seconds={80} className="k-demo-tape" />
                    <div className="k-wrap k-demo-grid">
                        <Eyebrow>Contours and giant type on paper</Eyebrow>
                        <PhotoStrip photos={HOME_COLLAGE.slice(0, 5)} tile={{ w: 230, h: 290 }} />
                    </div>
                </Section>

                <BottomBar
                    summary="Lang'ata Wheelers Racing Club and Friends · Recon"
                    total="KES 120,000"
                    action={<TagButton full>Pay KES 120,000</TagButton>}
                    back={<button type="button">Back</button>}
                />
            </main>
        </div>
    );
}
