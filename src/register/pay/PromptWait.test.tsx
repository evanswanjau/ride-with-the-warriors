import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { isOut, type PromptStatus } from './promptMachine';
import { PromptNote, PromptWait } from './PromptWait';

const wait = (status: PromptStatus, seconds = 0) =>
    renderToStaticMarkup(<PromptWait prompt={{ status, wait: seconds, error: '', edit: () => undefined }} onSend={() => undefined} />);
const note = (status: PromptStatus, error = '') => renderToStaticMarkup(<PromptNote prompt={{ status, wait: 0, error }} />);

describe('while a payment has no clear answer', () => {
    it.each(['waiting', 'late', 'busy', 'checking'] as const)('%s is not called a failure', status => {
        expect(isOut(status)).toBe(true);
        expect(wait(status)).not.toMatch(/fail|not confirmed|role="alert"/i);
    });

    it('a slow payment says not to pay again after the PIN, and offers a new prompt', () => {
        expect(wait('late')).toContain('do not pay again');
        expect(wait('late')).toContain('Send the prompt again');
    });

    it('a payment being checked offers no way to pay again', () => {
        expect(wait('checking')).toContain('Do not pay again');
        expect(wait('checking')).not.toContain('<button');
    });

    it('a prompt already out can be sent again only after the countdown', () => {
        expect(wait('busy', 42)).toMatch(/<button[^>]*disabled=""[^>]*>Send a new prompt in 42s</);
        expect(wait('busy', 0)).toMatch(/<button(?![^>]*disabled)[^>]*>Send a new prompt</);
    });
});

describe('above the form', () => {
    it('a lost answer is a note, not an error', () => {
        expect(note('unclear')).toContain('If a prompt reaches your phone');
        expect(note('unclear')).not.toMatch(/not confirmed/);
    });

    it('a clear no is an error with its reason', () => {
        expect(note('failed', 'The M-Pesa PIN was wrong. Try again.')).toMatch(/Payment not confirmed.*PIN was wrong/);
        expect(note('idle')).toBe('');
    });
});
