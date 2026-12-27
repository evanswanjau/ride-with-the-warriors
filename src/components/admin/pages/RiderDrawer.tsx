import { useEffect, useRef } from 'react';
import { AiOutlineClose } from 'react-icons/ai';
import type { AdminRegistration } from '../../../adminTypes';
import Bib from '../ui/Bib';
import { StatusPill } from '../ui/StatusPill';
import { cap, dayTime } from '../ui/format';
import { registrationGroups } from './registrationFields';
import RegistrationActions from './RegistrationActions';

interface RiderDrawerProps {
    reg: AdminRegistration;
    color?: string;
    amount: string;
    canChange: boolean;
    onChanged: () => void;
    onClose: () => void;
}

/** One rider: who they are, how to reach them, and every change an admin can make. */
export default function RiderDrawer({ reg, color, amount, canChange, onChanged, onClose }: RiderDrawerProps) {
    const closeRef = useRef<HTMLButtonElement>(null);
    const onCloseRef = useRef(onClose);
    useEffect(() => { onCloseRef.current = onClose; });
    useEffect(() => {
        const opener = document.activeElement as HTMLElement | null;
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
        window.addEventListener('keydown', onKey);
        return () => { window.removeEventListener('keydown', onKey); opener?.focus?.(); };
    }, []);

    return (
        <>
            <div className="ad-drawer-overlay" onClick={onClose} />
            <aside className="ad-drawer rd" role="dialog" aria-modal="true" aria-labelledby="rd-name">
                <div className="rd-head">
                    <Bib number={reg.bibNumber} color={color} large />
                    <div>
                        <h2 id="rd-name">{cap(reg.firstName)} {cap(reg.lastName)}</h2>
                        <p><StatusPill status={reg.status} /> {amount}</p>
                    </div>
                    <button ref={closeRef} className="ad-drawer-close" aria-label="Close" onClick={onClose}><AiOutlineClose /></button>
                </div>
                <div className="ad-drawer-body">
                    {registrationGroups(reg).map((fields, i) => (
                        <dl key={i} className="rd-fields">
                            {fields.map(f => <div key={f.label}><dt>{f.label}</dt><dd>{f.val}</dd></div>)}
                        </dl>
                    ))}
                    <p className="ad-sub">Registered {dayTime(reg.createdAt)}. Reference {reg.id}</p>
                </div>
                {canChange && <div className="ad-drawer-actions"><RegistrationActions reg={reg} onChanged={onChanged} /></div>}
            </aside>
        </>
    );
}
