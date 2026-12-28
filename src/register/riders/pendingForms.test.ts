import { describe, expect, it } from 'vitest';
import { saveOpenForms, type PendingForm } from './pendingForms';

/** A form as the rider step sees it: `el` stands in for its element. */
const form = (name: string, pending: boolean, saves: boolean, log: string[]): PendingForm => ({
    pending: () => pending,
    save: async () => { log.push(name); return saves; },
    element: () => ({ id: name }) as unknown as HTMLElement,
});

describe('Review saves the open forms first', () => {
    it('saves every filled form (a rider being added, a team name, typed invites) and goes on', async () => {
        const log: string[] = [];
        const result = await saveOpenForms([
            form('team name', true, true, log),
            form('rider', true, true, log),
            form('invites', true, true, log),
        ]);
        expect(result).toEqual({ ok: true });
        expect(log).toEqual(['team name', 'rider', 'invites']);
    });

    it('leaves forms with nothing new in them alone', async () => {
        const log: string[] = [];
        expect(await saveOpenForms([form('guardian', false, false, log), form('child', false, false, log)])).toEqual({ ok: true });
        expect(log).toEqual([]);
    });

    it('stops at a form it cannot save and points at it, so nothing typed is lost', async () => {
        const log: string[] = [];
        const result = await saveOpenForms([
            form('guardian', true, true, log),
            form('new child without a name', true, false, log),
            form('adult', true, true, log),
        ]);
        expect(result.ok).toBe(false);
        expect(result.ok ? null : (result.element as unknown as { id: string }).id).toBe('new child without a name');
        expect(log).toEqual(['guardian', 'new child without a name']);
    });

    it('goes straight on when no form is open', async () => {
        expect(await saveOpenForms(new Set())).toEqual({ ok: true });
    });
});
