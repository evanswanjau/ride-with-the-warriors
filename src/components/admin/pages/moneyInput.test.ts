import { describe, expect, it } from 'vitest';
import { cleanCode, codeMistake, parseKes } from './moneyInput';

describe('parseKes', () => {
    it('reads whole shillings, however they are written', () => {
        expect(parseKes('2,000')).toBe(2000);
        expect(parseKes(' 1 500 ')).toBe(1500);
    });
    it('refuses cents, nothing, zero and words', () => {
        for (const text of ['2000.50', '', '0', 'abc', '-5']) expect(parseKes(text), text).toBeNull();
    });
});

describe('M-Pesa codes', () => {
    it('drops spaces and small letters', () => expect(cleanCode(' tls4 abc123 ')).toBe('TLS4ABC123'));
    it('says when a code cannot be right', () => {
        expect(codeMistake('TLS4')).toMatch(/M-Pesa code/);
        expect(codeMistake('')).toMatch(/M-Pesa code/);
        expect(codeMistake('tls4 abc123')).toBeNull();
    });
});
