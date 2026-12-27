import { LuArrowDown, LuArrowUp, LuChevronsUpDown } from 'react-icons/lu';

export interface Sort { by: string; dir: 'asc' | 'desc' }

/** A column title that sorts: `first` is the direction of the first click, another click turns it round. */
export default function SortHead({ label, by, first = 'asc', sort, onSort }: { label: string; by: string; first?: Sort['dir']; sort: Sort; onSort: (sort: Sort) => void }) {
    const on = sort.by === by;
    const Icon = !on ? LuChevronsUpDown : sort.dir === 'asc' ? LuArrowUp : LuArrowDown;
    return (
        <th className="ad-th" aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
            <button type="button" className="ui-sort" onClick={() => onSort({ by, dir: on ? (sort.dir === 'asc' ? 'desc' : 'asc') : first })}>{label}<Icon aria-hidden /></button>
        </th>
    );
}
