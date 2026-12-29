import { describe, expect, it } from 'vite-plus/test';
import { fieldErrorProps } from './field-error';

describe('fieldErrorProps', () => {
    it('marks the field invalid and points it to its message', () => {
        expect(fieldErrorProps('amount-error', 'Enter an amount.')).toEqual({ 'aria-invalid': true, 'aria-describedby': 'amount-error' });
    });

    it('adds nothing when there is no message', () => {
        expect(fieldErrorProps('amount-error', undefined)).toEqual({});
        expect(fieldErrorProps('amount-error', '')).toEqual({});
    });
});
