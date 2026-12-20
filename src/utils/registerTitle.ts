/** Page titles of the registration flow: /register/<step> and /military/register/<step>. */
const STEPS: Record<string, string> = {
    circuit: 'Choose Your Circuit',
    type: 'Registration Type',
    riders: 'Who Is Riding',
    review: 'Review Registration',
};

/** The title for a registration page; null for any other page. */
export function registerTitle(path: string): string | null {
    const m = path.match(/^\/(military\/)?register(?:\/([a-z]+))?\/?$/);
    if (!m) return null;
    const base = m[1] ? 'Military Registration' : 'Register';
    const step = m[2] ? STEPS[m[2]] : undefined;
    return step ? `${base} – ${step}` : base;
}
