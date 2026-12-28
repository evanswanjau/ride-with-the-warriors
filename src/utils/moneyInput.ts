/** Reading what people type about money: an admin who records it, a rider who reports it. */

/** Whole shillings, at least 1: "2,000" is 2000. Null when it is anything else. */
export function parseKes(text: string): number | null {
    const digits = text.replace(/[,\s]/g, '');
    return /^\d+$/.test(digits) && Number(digits) >= 1 ? Number(digits) : null;
}

/** An M-Pesa code as M-Pesa writes it. */
export const cleanCode = (text: string): string => text.replace(/\s/g, '').toUpperCase();

export const codeMistake = (text: string): string | null =>
    (/^[A-Z0-9]{8,15}$/.test(cleanCode(text)) ? null : 'Enter the M-Pesa code, like TLS4ABC123.');
