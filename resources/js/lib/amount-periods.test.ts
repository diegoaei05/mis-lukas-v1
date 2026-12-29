import { describe, expect, it } from 'vite-plus/test';
import { lastMonthOf, latestStart } from './amount-periods';

const always = { month: null, year: null };
const april = { month: 4, year: 2026 };
const january = { month: 1, year: 2027 };

describe('lastMonthOf', () => {
    it('ends an amount the month before the next one starts', () => {
        expect(lastMonthOf([always, april, january], 0)).toEqual({ month: 3, year: 2026 });
    });

    it('goes back to December when the next amount starts in January', () => {
        expect(lastMonthOf([always, april, january], 1)).toEqual({ month: 12, year: 2026 });
    });

    it('has no last month for the latest amount', () => {
        expect(lastMonthOf([always, april, january], 2)).toBeNull();
    });

    it('does not depend on the order of the rows', () => {
        expect(lastMonthOf([january, always, april], 1)).toEqual({ month: 3, year: 2026 });
    });
});

describe('latestStart', () => {
    it('finds the amount that starts last', () => {
        expect(latestStart([january, always, april])).toBe(0);
        expect(latestStart([always])).toBe(0);
    });
});
