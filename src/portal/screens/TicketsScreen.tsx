import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { LuLock } from 'react-icons/lu';
import { useCurrentEvent } from '../../hooks/useCurrentEvent';
import { TagLink } from '../../kit';
import { usePortalData } from '../PortalData';
import { YearSwitch } from '../EntryCard';
import { RemoveTickets } from '../RemoveTickets';
import { ReportPayment } from '../ReportPayment';
import { beingChecked } from '../reports';
import { isPastYear } from '../event';
import { Callout, Empty, LoadState, ScreenHeader, StatusChip } from '../ui';
import { fmtDate, fmtKes, isPaid, rafflePayload } from '../format';

const TicketsScreen = () => {
    const { history, year, setYear, reload } = usePortalData();
    const { event } = useCurrentEvent();
    const [removed, setRemoved] = useState(0);
    const tickets = history?.raffleTickets ?? [];
    const donations = history?.donations ?? [];
    const unpaid = tickets.filter(t => t.status === 'UNPAID');
    // They were bought together, so one payment and one report is for all of them.
    const report = unpaid.find(t => t.paymentReport)?.paymentReport;
    const current = !!history && !isPastYear(history.year);
    const pay = (
        <TagLink to={`/raffle/payment/bulk?ids=${unpaid.map(t => t.id).join(',')}`} full>
            Pay for {unpaid.length} {unpaid.length === 1 ? 'ticket' : 'tickets'}
        </TagLink>
    );

    return (
        <>
            <ScreenHeader title="Tickets"><p>Your raffle tickets and donations.</p></ScreenHeader>
            <div className="rp-page">
                {history && <YearSwitch years={history.years} year={year} onChange={setYear} />}
                <LoadState />

                {history && (
                    <div className="rp-split">
                        <section className="rp-stack" aria-labelledby="rp-raffle">
                            <h2 id="rp-raffle" className="rp-h2">Raffle tickets</h2>
                            {removed > 0 && <div role="status"><Callout kind="ok">{removed} unpaid {removed === 1 ? 'ticket' : 'tickets'} removed.</Callout></div>}
                            {tickets.length === 0 && <Empty><p>No raffle tickets for {history.year}.</p><TagLink to="/raffle/step/1" variant="outline">See the raffle</TagLink></Empty>}
                            <ul className="rp-stack">
                                {tickets.map(t => (
                                    <li key={t.id} className="k-card rp-ticket">
                                        {t.ticketNumber ? (
                                            <QRCodeSVG value={rafflePayload(t.ticketNumber)} size={112} marginSize={3} className="rp-ticket-qr" role="img" aria-label={`QR code for ticket ${t.ticketNumber}`} />
                                        ) : (
                                            <span className="rp-ticket-ph" aria-hidden><LuLock size={22} /></span>
                                        )}
                                        <div className="rp-ticket-main">
                                            <p className="rp-ticket-no">{t.ticketNumber ?? 'Number after payment'}</p>
                                            <p className="rp-sub">Bought {fmtDate(t.createdAt)}{t.paymentFailed ? ' · last payment failed' : ''}</p>
                                            <StatusChip status={t.status} />
                                        </div>
                                    </li>
                                ))}
                            </ul>
                            {unpaid.length > 0 && (current ? <ReportPayment item={{ raffleTicketIds: unpaid.map(t => t.id) }} report={report}>{pay}</ReportPayment> : pay)}
                            {/* The server removes the current event's tickets, whatever year is shown. */}
                            {unpaid.length > 0 && !beingChecked(report) && history.year === event?.year && (
                                <RemoveTickets count={unpaid.length} onRemoved={n => { setRemoved(n); void reload(); }} />
                            )}
                        </section>

                        <section className="rp-stack" aria-labelledby="rp-donations">
                            <h2 id="rp-donations" className="rp-h2">Donations</h2>
                            {donations.length === 0 ? (
                                <Empty><p>No donations for {history.year}.</p></Empty>
                            ) : (
                                <ul className="rp-list">
                                    {donations.map(d => (
                                        <li key={d.id} className="rp-row">
                                            <div className="rp-row-main">
                                                <p className="rp-row-title">{fmtKes(d.amount)}</p>
                                                <p className="rp-sub">{fmtDate(d.createdAt)}</p>
                                            </div>
                                            <StatusChip status={d.status} />
                                            {current && !isPaid(d.status) && (
                                                <div className="rp-row-full rp-stack"><ReportPayment item={{ donationId: d.id }} report={d.paymentReport} label={`donation of ${fmtKes(d.amount)}`} /></div>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <TagLink to="/donate" variant="outline" full>Make a donation</TagLink>
                        </section>
                    </div>
                )}
            </div>
        </>
    );
};

export default TicketsScreen;
