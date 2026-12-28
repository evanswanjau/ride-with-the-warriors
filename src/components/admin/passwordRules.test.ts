import { describe, expect, it } from 'vitest';
import { passwordMistakes } from './passwordRules';

describe('passwordMistakes', () => {
    it('asks for 10 characters, then the same twice', () => {
        expect(passwordMistakes('short', 'short')).toEqual({ password: 'Use at least 10 characters.', confirm: null });
        expect(passwordMistakes('long enough', 'long enuogh')).toEqual({ password: null, confirm: 'The two passwords are different.' });
        expect(passwordMistakes('long enough', 'long enough')).toEqual({ password: null, confirm: null });
    });
});
