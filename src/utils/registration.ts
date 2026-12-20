
/** Message from an unknown thrown value, with a fallback. */
export const getErrorMessage = (err: unknown, fallback: string): string =>
    (err instanceof Error && err.message) || fallback;

/** Age today, or on the day given (an ISO date: ride day decides a rider's category). */
export const calculateAge = (dob: string, on?: string | null): number | null => {
    if (!dob) return null;
    const birthDate = new Date(dob);
    const today = on ? new Date(on) : new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    return age;
};
