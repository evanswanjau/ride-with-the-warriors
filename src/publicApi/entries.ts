/**
 * Registration calls: the account's saved draft, team invites, payment and the pay-later link.
 * Every draft change answers with the whole draft, so screens replace what they show with it.
 */
import { request } from './http';
import type {
    Draft, DraftHeader, InviteInfo, InviteMember, PastEntry, PayLinkEntry, RegistrationView, RiderFields, SavedRider,
} from './entryTypes';
import type { RiderReport } from './types';

const id = (v: string) => encodeURIComponent(v);
const s = { session: true } as const;

type DraftReply = { draft: Draft };
/** The M-Pesa prompt was sent (or, in simulation, the payment recorded). */
export type PromptReply = { success?: boolean; message?: string };

export const entriesApi = {
    draft: () => request<{ draft: Draft | null }>('/entries/draft', s),
    saveHeader: (header: DraftHeader) => request<DraftReply>('/entries/draft', { ...s, method: 'PUT', body: header }),
    addSavedRider: (riderProfileId: string) =>
        request<DraftReply & { riderId: string }>('/entries/draft/riders', { ...s, method: 'POST', body: { riderProfileId } }),
    addRider: (rider: RiderFields) => request<DraftReply & { riderId: string }>('/entries/draft/riders', { ...s, method: 'POST', body: { rider } }),
    editRider: (riderId: string, changes: Partial<RiderFields>) =>
        request<DraftReply>(`/entries/draft/riders/${id(riderId)}`, { ...s, method: 'PATCH', body: changes }),
    removeRider: (riderId: string) => request<DraftReply>(`/entries/draft/riders/${id(riderId)}`, { ...s, method: 'DELETE' }),
    /** An entry that costs nothing (a declared military entry). */
    confirmFree: () => request<{ entry: Draft }>('/entries/draft/confirm', { ...s, method: 'POST' }),
    /** Start from an earlier entry: the same riders, or for a team the captain plus unsent invites. */
    copyFrom: (fromEntryId: string) =>
        request<DraftReply & { skipped: { firstName: string; lastName: string; reason: string }[]; invited: number }>(
            '/entries/draft/copy', { ...s, method: 'POST', body: { fromEntryId } }),
    invite: (members: InviteMember[], send = true) =>
        request<DraftReply>('/entries/draft/invites', { ...s, method: 'POST', body: { members, send } }),
    /** Sends the given invites again, or every unsent one. */
    sendInvites: (inviteIds?: string[]) =>
        request<DraftReply>('/entries/draft/invites/send', { ...s, method: 'POST', body: inviteIds ? { inviteIds } : {} }),
    withdrawInvite: (inviteId: string) => request<DraftReply>(`/entries/draft/invites/${id(inviteId)}`, { ...s, method: 'DELETE' }),
    joinWaitlist: () => request<DraftReply>('/entries/draft/waitlist', { ...s, method: 'POST' }),
    leaveWaitlist: () => request<DraftReply>('/entries/draft/waitlist', { ...s, method: 'DELETE' }),
    /** A team paying rider by rider: sends each unpaid rider (or one) their own link; the first call fixes the team. */
    shareLinks: (entryId: string, riderId?: string) =>
        request<{ entryId: string; riders: { riderId: string; firstName: string; amount: number; link: string; sentTo: ('SMS' | 'EMAIL')[] }[] }>(
            `/entries/${id(entryId)}/share-links`, { ...s, method: 'POST', body: riderId ? { riderId } : {} }),
    /** A member takes themself off an unpaid team; whoever made a team paying rider by rider gives it up while nobody has paid. */
    leave: (entryId: string) => request<{ ok?: boolean }>(`/entries/${id(entryId)}/leave`, { ...s, method: 'POST' }),
    payLink: (entryId: string) =>
        request<{ link: string; sentTo: ('SMS' | 'EMAIL')[] }>(`/entries/${id(entryId)}/pay-link`, { ...s, method: 'POST', body: { send: true } }),
};

export const registrationsApi = {
    /** An entry seen through one of its rider rows: amount, status, riders and bibs. */
    get: (registrationId: string) => request<{ registration: RegistrationView }>(`/registrations/${id(registrationId)}`, s),
    pay: (registrationId: string, phoneNumber: string) =>
        request<PromptReply>('/registrations/pay/stk-push', { ...s, method: 'POST', body: { registrationId, phoneNumber } }),
};

export const invitesApi = {
    open: (token: string) => request<{ invite: InviteInfo }>(`/invites/${id(token)}`, s),
    accept: (token: string, rider: RiderFields) =>
        request<{ riderId: string; teamName: string | null }>(`/invites/${id(token)}/accept`, { ...s, method: 'POST', body: rider }),
};

export const payLinksApi = {
    get: (token: string) => request<{ entry: PayLinkEntry }>(`/pay/${id(token)}`),
    pay: (token: string, phoneNumber: string) => request<PromptReply>(`/pay/${id(token)}/stk-push`, { method: 'POST', body: { phoneNumber } }),
};

export const meApi = {
    savedRiders: () => request<{ riders: SavedRider[] }>('/me/rider-profiles', s),
    editSavedRider: (riderProfileId: string, changes: Partial<RiderFields>) =>
        request<{ rider: SavedRider }>(`/me/rider-profiles/${id(riderProfileId)}`, { ...s, method: 'PATCH', body: changes }),
    bikeHire: (bikeHireId: string) => request<{ bikeHire: { id: string; status: string; amount: number; paymentReport?: RiderReport | null } }>(`/me/bike-hire/${id(bikeHireId)}`, s),
    payBikeHire: (bikeHireId: string, phoneNumber: string) =>
        request<PromptReply>(`/me/bike-hire/${id(bikeHireId)}/pay`, { ...s, method: 'POST', body: { phoneNumber } }),
    entries: (year: number) => request<{ registrations: PastEntry[] }>(`/me/history?year=${year}`, s),
};
