import { useState } from 'react';
import './flip.css';

/**
 * A number on a flip-clock card. When it changes, the top half of the old number drops to show the new one.
 * The flaps are hidden from screen readers: give the countdown around it an aria-label.
 */
const FlipNumber = ({ value }: { value: string | number }) => {
    const text = String(value);
    const [shown, setShown] = useState({ now: text, was: text });
    if (text !== shown.now) setShown({ now: text, was: shown.now });
    const { now, was } = shown;

    return (
        <span className="flip">
            <span className="flip-size">{now}</span>
            <span className="flip-half flip-top" data-n={now} aria-hidden />
            <span className="flip-half flip-bottom" data-n={was} aria-hidden />
            {/* A new key per value starts the drop again. */}
            {was !== now && <span key={`old-${now}`} className="flip-half flip-top flip-drop" data-n={was} aria-hidden />}
            {was !== now && <span key={`new-${now}`} className="flip-half flip-bottom flip-land" data-n={now} aria-hidden />}
        </span>
    );
};

export default FlipNumber;
