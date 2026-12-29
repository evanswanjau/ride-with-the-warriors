// @vitest-environment jsdom
/** What was done is still said after the page is made anew (another current year, other access). */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminEvent } from '../../adminTypes';
import type { AdminUser } from '../../types';

const server = vi.hoisted(() => ({ years: [] as number[], date: {} as Record<number, string> }));
vi.mock('./api/adminApi', () => {
    const event = (year: number): AdminEvent => ({ year, name: `Ride ${year}`, current: year === server.years[0], date: server.date[year] ?? null });
    return {
        adminApi: {
            events: {
                current: async () => ({ event: event(server.years[0]) }),
                list: async () => ({ events: server.years.map(event) }),
                create: async (year: number) => { server.years = [year, ...server.years]; return { event: event(year) }; },
                readiness: async () => ({ ready: true, checks: [] }),
            },
            announcements: { list: async () => ({ on: false, items: [] }) },
            admins: {
                list: async () => ({ admins: [{ id: 'me', name: 'Wanjiku', email: 'w@test.local', role: 'super_admin', areas: [] }], invites: [] }),
                update: async () => ({}),
            },
        },
    };
});

import AdminLayout from './AdminLayout';
import AdminsPage from './pages/AdminsPage';
import EventsPage from './pages/EventsPage';

const SUPER: AdminUser = { id: 'me', name: 'Wanjiku', role: 'super_admin', areas: [] };
let root: Root;
let box: HTMLElement;

const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(50); });
const show = async (path: string, admin = SUPER) => {
    await act(async () => root.render(
        <MemoryRouter initialEntries={[path]}>
            <Routes>
                <Route path="/admin" element={<AdminLayout admin={admin} onLogout={() => undefined} />}>
                    <Route path="events" element={<EventsPage />} />
                    <Route path="admins" element={<AdminsPage />} />
                </Route>
            </Routes>
        </MemoryRouter>,
    ));
    await settle();
};
const press = async (name: string, within: ParentNode = box) => {
    const button = [...within.querySelectorAll('button')].find(b => (b.getAttribute('aria-label') ?? b.textContent)?.trim() === name);
    expect(button, `button "${name}"`).toBeTruthy();
    await act(async () => button!.click());
    await settle();
};
const dialog = () => box.querySelector('dialog')!;
const said = () => [...box.querySelectorAll('[role=status]')].map(s => s.textContent).join('');

beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    vi.useFakeTimers();
    // jsdom has no modal dialogs.
    HTMLDialogElement.prototype.showModal = function () { this.open = true; };
    HTMLDialogElement.prototype.close = function () { this.open = false; };
    server.years = [2026];
    server.date = {};
    box = document.body.appendChild(document.createElement('div'));
    root = createRoot(box);
});

afterEach(async () => {
    await act(async () => root.unmount());
    box.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('the message after an action that makes the page anew', () => {
    it('"2027 started" stays long enough to read, over the new year\'s page, then goes', async () => {
        await show('/admin/events');
        expect(box.querySelector('#ev-now')?.textContent).toBe('2026 on the website');
        await press('Start 2027');
        await press('Start 2027', dialog());

        expect(box.querySelector('#ev-now')?.textContent).toBe('2027 on the website');
        expect(box.querySelector<HTMLSelectElement>('.ad-year-select')?.value).toBe('2027');
        await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
        expect(said()).toBe('2027 started. Set its dates, then open registration when ready.');
        await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
        expect(said()).toBe('');
    });

    it('is still there when an admin has changed their own access', async () => {
        await show('/admin/admins');
        await press('Disable Wanjiku');
        await press('Disable', dialog());
        expect(said()).toBe('Wanjiku disabled.');
        // The server's answer: no longer a super admin, so the page is replaced.
        await show('/admin/admins', { ...SUPER, role: 'admin', areas: ['money'] });
        expect(box.querySelector('#am-list')).toBeNull();
        expect(said()).toBe('Wanjiku disabled.');
    });
});
