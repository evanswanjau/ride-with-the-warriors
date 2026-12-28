import { useId } from 'react';
import { AREAS, JOBS, toggleArea, toggleJob, toggleSuper, type Pick } from '../access';
import { ROLE_LABELS } from '../roles';
import { ChoiceField } from '../ui/Field';

const LEVELS = [['admin', ROLE_LABELS.admin], ['viewer', ROLE_LABELS.viewer]] as const;

/** What someone may open: a job ticks the boxes, and the boxes are what counts. */
export default function AccessField({ value, onChange, error }: { value: Pick; onChange: (pick: Pick) => void; error: string | null }) {
    const id = useId();
    const boss = value.role === 'super_admin';
    return (
        <>
            <fieldset className="ui-field is-wide">
                <legend>Job</legend>
                <div className="mn-kinds am-jobs">
                    {JOBS.map(j => <button key={j.label} type="button" aria-pressed={!boss && value.jobs.includes(j.label)} onClick={() => onChange(toggleJob(value, j.label))}>{j.label}</button>)}
                    <button type="button" aria-pressed={boss} onClick={() => onChange(toggleSuper(value))}>{ROLE_LABELS.super_admin}</button>
                </div>
            </fieldset>
            {boss ? <p>Sees and changes everything, deletes, and manages the admins.</p> : (
                <>
                    <fieldset className="ui-field is-wide" aria-describedby={error ? id : undefined}>
                        <legend>Can use</legend>
                        <div className="am-areas">
                            {AREAS.map(a => <label key={a.id}><input type="checkbox" checked={value.areas.includes(a.id)} onChange={() => onChange(toggleArea(value, a.id))} /><span><b>{a.label}</b><small>{a.note}</small></span></label>)}
                        </div>
                        {error && <small id={id} role="alert">{error}</small>}
                    </fieldset>
                    <ChoiceField wide label="In these" value={value.role} options={LEVELS} onChange={role => onChange({ ...value, role: role as Pick['role'] })} />
                </>
            )}
        </>
    );
}
