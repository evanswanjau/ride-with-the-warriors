import type { ReactNode } from 'react';

export type Fact = readonly [label: string, value: ReactNode];

/** Labels with their values, one under the other, in a window. */
export default function Facts({ facts }: { facts: readonly Fact[] }) {
    return <dl className="ui-facts is-wide">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}
