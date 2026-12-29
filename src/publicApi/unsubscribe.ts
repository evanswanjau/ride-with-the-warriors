/**
 * The unsubscribe link of news messages. No login: the id in the link is the key.
 * Reading changes nothing; `stop` and `restart` do.
 */
import { request } from './http';

export interface Unsubscribe {
    /** Masked by the server. */
    contact: string;
    channel: 'EMAIL' | 'SMS';
    optedOut: boolean;
}

const path = (id: string) => `/unsubscribe/${encodeURIComponent(id)}`;

export const unsubscribeApi = {
    get: (id: string) => request<Unsubscribe>(path(id)),
    stop: (id: string) => request<{ optedOut: boolean }>(path(id), { method: 'POST' }),
    restart: (id: string) => request<{ optedOut: boolean }>(path(id), { method: 'DELETE' }),
};
