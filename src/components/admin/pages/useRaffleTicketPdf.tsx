import { useState } from 'react';
import type { AdminEvent, AdminRaffleTicket } from '../../../adminTypes';
import AdminRaffleTicketsPrint from '../AdminRaffleTicketsPrint';
import { adminApi } from '../api/adminApi';
import { errorMessage } from '../api/http';

const PRINT_LIMIT = 5000;
// The ticket pages need a moment to render (QR codes, logo) before they are captured.
const RENDER_WAIT_MS = 2000;

/**
 * "Print tickets": renders every paid ticket off screen, captures each A4
 * page as an image and saves one PDF. `printArea` must be rendered by the page.
 * `event`: the chosen year's; its ride day is the draw date on the tickets.
 */
export function useRaffleTicketPdf(year: number | undefined, event: AdminEvent | undefined) {
    const [tickets, setTickets] = useState<AdminRaffleTicket[]>([]);
    const [printing, setPrinting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const generate = async () => {
        setPrinting(true);
        setError(null);
        try {
            const { tickets: paid } = await adminApi.raffle.list({ year, limit: PRINT_LIMIT, status: 'PAID' });
            if (!paid.length) {
                setError('There are no paid tickets to print yet.');
                return;
            }
            setTickets(paid);
            const [{ jsPDF }, { toPng }] = await Promise.all([import('jspdf'), import('html-to-image'), new Promise(r => setTimeout(r, RENDER_WAIT_MS))]);

            const container = document.getElementById('raffle-print-container');
            if (!container) throw new Error('The tickets could not be drawn. Please try again.');
            const pages = container.querySelectorAll<HTMLElement>('.raffle-print-page');
            const pdf = new jsPDF('p', 'mm', 'a4');
            for (let i = 0; i < pages.length; i++) {
                if (i > 0) pdf.addPage();
                pdf.addImage(await toPng(pages[i], { pixelRatio: 1.5, backgroundColor: '#ffffff' }), 'PNG', 0, 0, 210, 297);
            }
            pdf.save(`RWTW_Raffle_Tickets_${year ?? 'All'}_${new Date().toISOString().split('T')[0]}.pdf`);
        } catch (e) {
            setError(errorMessage(e, e instanceof Error ? e.message : 'The PDF could not be made. Please try again.'));
        } finally {
            setPrinting(false);
            setTickets([]);
        }
    };

    const printArea = (
        <div style={{ position: 'fixed', left: '-10000mm', top: 0, pointerEvents: 'none', zIndex: -1000 }}>
            {printing && <AdminRaffleTicketsPrint year={year} drawDate={event?.date} tickets={tickets.filter(t => t.ticketNumber).map(t => ({ ...t, id: t.ticketNumber ?? '' }))} />}
        </div>
    );

    return { printing, generate, printArea, error, clearError: () => setError(null) };
}
