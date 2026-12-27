import type { CommsPreview } from '../../../adminTypes';
import { EmptyState } from '../ui/Feedback';

interface MessagesPreviewProps {
    preview: CommsPreview | null;
    loading: boolean;
    testMode: boolean;
}

/** Right-hand panel of the Messages page: who will receive it, sample messages, delivery results. */
export default function MessagesPreview({ preview, loading, testMode }: MessagesPreviewProps) {
    return (
        <div className="ad-panel ad-compose-preview">
            <div className="ad-panel-head">
                <div className="ad-panel-title">Preview</div>
            </div>
            <div className="ad-panel-body">
                {!preview && !loading && <EmptyState>Write a message and press “Generate Preview” to see how it looks and who gets it.</EmptyState>}
                {loading && <EmptyState>Loading preview…</EmptyState>}
                {preview && (
                    <div className="ad-stack">
                        <div className="ad-m-grid">
                            <div>
                                <div className="ad-kpi-label">Recipients</div>
                                <div className="ad-kpi-value">{preview.recipientsCount}</div>
                            </div>
                            <div>
                                <div className="ad-kpi-label">Result</div>
                                <div className="ad-strong" style={{ paddingTop: 6 }}>{testMode ? 'SIMULATED' : 'SENT'}</div>
                            </div>
                        </div>

                        {preview.sampleRecipients && preview.sampleRecipients.length > 0 && (
                            <div>
                                <div className="ad-kpi-label" style={{ marginBottom: 8 }}>Sample messages</div>
                                <div className="ad-stack" style={{ maxHeight: 400, overflowY: 'auto' }}>
                                    {preview.sampleRecipients.map((r, idx: number) => (
                                        <div key={idx} className="ad-box" style={{ gap: 4 }}>
                                            <div className="ad-strong">{r.name || 'Unknown User'}</div>
                                            <div className="ad-feed-sub">{r.contact || 'No Info'}</div>
                                            <div style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', marginTop: 4 }}>{r.compiledMessage}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {(preview.smsStats || preview.emailStats) && (
                            <div>
                                <div className="ad-kpi-label" style={{ marginBottom: 8 }}>Delivered</div>
                                {preview.smsStats && <div>SMS: <strong className="ad-strong">{preview.smsStats.success}</strong></div>}
                                {preview.emailStats && <div>Email: <strong className="ad-strong">{preview.emailStats.success}</strong></div>}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
