/** One registration step: the dark top with the route progress, the step, then the bottom bar. */
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { RouteProgress } from '../kit';
import CivilianSwitch from './CivilianSwitch';
import { useDraft } from './DraftContext';
import { Top27 } from './Frame27';

const STEPS = ['circuit', 'type', 'riders', 'review'] as const;

export default function StepFrame({ step, title, lead, footer, children }: {
    step: 1 | 2 | 3 | 4; title: string; lead: ReactNode; footer: ReactNode; children: ReactNode;
}) {
    const { draft, base } = useDraft();
    const navigate = useNavigate();
    return (
        <div className="k-root r27">
            <Top27 eyebrow={`Step ${step} of 4`} title={title} lead={lead}>
                <RouteProgress step={step} onStep={n => { if (n <= 1 || draft) navigate(`${base}/${STEPS[n - 1]}`); }} />
            </Top27>
            <div className="r27-body">
                <div className="r27-in">
                    <CivilianSwitch />
                    {children}
                </div>
            </div>
            {footer}
        </div>
    );
}
