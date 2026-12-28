import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AdminRaffleTicketsPrint from './AdminRaffleTicketsPrint';

const tickets = [{ id: 'AA001', firstName: 'Amina', lastName: 'Wanjiru', status: 'PAID' }];
const print = (year?: number, date?: string | null) => renderToStaticMarkup(<AdminRaffleTicketsPrint tickets={tickets} year={year} drawDate={date} />);

describe('the printed raffle ticket', () => {
    it("carries the chosen event's year and date, whatever the time zone", () => {
        const page = print(2027, '2027-05-09T00:00:00.000Z');
        expect(page).toContain('>Official Entry 2027<');
        expect(page).toContain('>Draw Date: 09 May 2027<');
        expect(page).not.toContain('2026');
    });

    it('leaves the date out when the event has none', () => {
        expect(print(2027, null)).not.toContain('Draw Date');
        expect(print(2027, 'soon')).not.toContain('Draw Date');
        expect(print()).toContain('>Official Entry<');
    });
});
