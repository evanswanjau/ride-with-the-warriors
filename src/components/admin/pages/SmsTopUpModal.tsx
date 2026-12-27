/** How to buy more SMS credits (M-Pesa pay bill). */
export default function SmsTopUpModal({ onClose }: { onClose: () => void }) {
    return (
        <div className="ad-modal-overlay">
            <div className="ad-modal" style={{ maxWidth: 460 }}>
                <div className="ad-modal-header"><h3 className="ad-modal-title">Top up SMS credits</h3></div>
                <div className="ad-modal-body">
                    <ol style={{ margin: 0, paddingLeft: 20, listStyle: 'decimal', display: 'grid', gap: 10, fontSize: 14 }}>
                        <li>Select <strong>Pay Bill</strong> on M-Pesa</li>
                        <li>Business Number: <strong>4093753</strong></li>
                        <li>Account: <strong>Airborne</strong></li>
                        <li>Amount: <strong>Enter any amount</strong></li>
                    </ol>
                    <div className="ad-help">Your SMS credits are updated in your TextSMS account after payment.</div>
                </div>
                <div className="ad-modal-footer">
                    <button className="ad-btn" onClick={onClose}>Close</button>
                    <button className="ad-btn ad-btn-primary" onClick={() => window.location.reload()}>Done, refresh</button>
                </div>
            </div>
        </div>
    );
}
