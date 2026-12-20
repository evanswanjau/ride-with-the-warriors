/**
 * Words the 2027 site must not use (guide section 8): nothing that promises care or recovery,
 * no military-operation language, and on 2027 pages no talk of 2026.
 * Each entry is a label and the pattern that finds it, whole words only, so "health" and
 * "commandment" pass while "healing" and "counselling" do not.
 */
const CARE_AND_MILITARY: readonly (readonly [string, string])[] = [
    ['treatment', 'treatments?'],
    ['therapy', 'therap\\w*'],
    ['counsel', 'counsel\\w*'],
    ['cure', 'cure[sd]?'],
    ['clinic', 'clinic\\w*'],
    ['heal', 'heal(?:s|ed|ing|er|ers)?'],
    ['recovery', 'recover(?:y|ed|ing|s)?'],
    ['mission', 'missions?'],
    ['deploy', 'deploy\\w*'],
    ['combat', 'combat\\w*'],
    ['command', 'command(?:s|ed|er|ers|ing)?'],
    ['battle', 'battle\\w*'],
];
const PAST: readonly (readonly [string, string])[] = [
    ['2026', '2026'],
    ['last year', 'last\\s+year'],
];

/** Labels of every banned word found in `text`, in list order. `page2027: false` allows past years. */
export function findBannedWords(text: string, opts: { page2027?: boolean } = {}): string[] {
    const list = opts.page2027 === false ? CARE_AND_MILITARY : [...CARE_AND_MILITARY, ...PAST];
    return list.filter(([, pattern]) => new RegExp(`\\b${pattern}\\b`, 'i').test(text)).map(([label]) => label);
}
