/** Placeholder for a picture or logo that does not exist yet: slot colour, dashed border, short label. */
export function PictureSlot({ label, ratio }: { label: string; ratio: string }) {
    return (
        <div className="k-slot" role="img" aria-label={label} style={{ aspectRatio: ratio }}>
            {label}
        </div>
    );
}
