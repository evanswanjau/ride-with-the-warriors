/** The four routes, as Home and the Circuits page show them. */
import { HOME27 } from '../../data/highlights';

export const ROUTES = [
    { id: 'blitz', photo: HOME27.blitz, pos: '50% 22%', km: '120', name: 'Blitz Circuit', kind: 'Competitive', via: 'Ulinzi · Kibiko · Kimuka · Enkang Sidai · back', d: 'M10 44 L44 34 L70 40 L104 16 L138 26 L172 8 L210 18' },
    { id: 'recon', photo: HOME27.recon, pos: '50% 12%', km: '60', name: 'Recon Circuit', kind: 'Competitive', via: 'Ulinzi · Kibiko · Kimuka · back', d: 'M10 44 L50 36 L84 40 L120 22 L160 28 L210 14' },
    { id: 'corporate', photo: HOME27.corporate, pos: '50% 20%', km: '30', name: 'Corporate Challenge', kind: 'Non-competitive', via: "Ulinzi · Galleria · Lang'ata Road · Ebul Bul · back", d: 'M10 44 L60 40 L100 42 L150 32 L210 34' },
    { id: 'family', photo: HOME27.family, pos: '50% 40%', km: '5', name: 'Family Fun Ride', kind: 'Leisure', via: 'Inside Ulinzi Sports Complex', d: 'M10 44 C60 6 160 6 210 44' },
] as const;
