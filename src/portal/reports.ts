import type { RiderReport } from '../publicApi';

/** The rider said they paid and we are looking: nothing on the account asks them to pay it again. */
export const beingChecked = (report: RiderReport | null | undefined) => report?.status === 'OPEN';
