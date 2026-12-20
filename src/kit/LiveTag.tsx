/** A figure that is truly live (days to go, places left): paper pill, ink edge, pulsing finish-green dot. */
export function LiveTag({ value, caption }: { value: string | number; caption: string }) {
    return (
        <div className="k-live">
            <i aria-hidden="true" />
            <span>
                <span className="k-live__num">{value}</span> <span className="k-live__cap">{caption}</span>
            </span>
        </div>
    );
}
