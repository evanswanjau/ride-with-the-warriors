import { describe, expect, it } from 'vitest';
import { registerTitle } from './registerTitle';

describe('registerTitle', () => {
    it('names each step of the new flow', () => {
        expect(registerTitle('/register/circuit')).toBe('Register – Choose Your Circuit');
        expect(registerTitle('/register/riders')).toBe('Register – Who Is Riding');
        expect(registerTitle('/military/register/review')).toBe('Military Registration – Review Registration');
        expect(registerTitle('/register')).toBe('Register');
    });

    it('leaves other pages alone', () => {
        expect(registerTitle('/raffle/step/1')).toBeNull();
        expect(registerTitle('/registered')).toBeNull();
    });
});
