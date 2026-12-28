import type { AdminRaffleTicket } from '../../../adminTypes';

/** In a sentence: "ticket RW-0012". */
export const ticketName = (t: AdminRaffleTicket): string => (t.ticketNumber ? `ticket ${t.ticketNumber}` : 'a ticket without a number');
