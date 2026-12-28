import { useEffect, useRef, useState } from 'react';
import { LuSearch } from 'react-icons/lu';

interface SearchBoxProps {
    value: string;
    /** Called once typing stops for a moment. */
    onSearch: (value: string) => void;
    placeholder: string;
    label?: string;
    autoFocus?: boolean;
}

/** Search box that waits for a pause in typing. Follows `value` when it changes from outside (Clear all, a link). */
export default function SearchBox({ value, onSearch, placeholder, label = 'Search', autoFocus }: SearchBoxProps) {
    const [text, setText] = useState(value);
    const [sent, setSent] = useState(value);
    const [seen, setSeen] = useState(value);
    if (value !== seen) {
        setSeen(value);
        // Our own search coming back must not undo what was typed since.
        if (value !== sent) { setSent(value); setText(value); }
    }

    const search = useRef(onSearch);
    useEffect(() => { search.current = onSearch; });
    useEffect(() => {
        if (text === sent) return;
        const timer = setTimeout(() => { setSent(text); search.current(text); }, 350);
        return () => clearTimeout(timer);
    }, [text, sent]);

    return (
        <label className="ui-search">
            <LuSearch aria-hidden />
            <input type="search" aria-label={label} value={text} onChange={e => setText(e.target.value)} placeholder={placeholder} autoFocus={autoFocus} />
        </label>
    );
}
