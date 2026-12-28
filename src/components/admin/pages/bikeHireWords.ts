import type { BikeHireStatus } from '../../../adminTypes';

/** A hire's status in plain words, in the order it goes through them. */
export const HIRE_WORDS: Record<BikeHireStatus, string> = { PENDING: 'Not paid', PAID: 'Paid', COLLECTED: 'Collected', RETURNED: 'Returned' };
