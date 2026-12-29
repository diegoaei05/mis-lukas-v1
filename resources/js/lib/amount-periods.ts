export type AmountStart = {
    month: number | null;
    year: number | null;
};

const monthsPerYear = 12;

/** The start as one number, so that two months can be compared. No month means always, which comes first. */
function startIndex({ month, year }: AmountStart): number {
    return month === null || year === null ? Number.NEGATIVE_INFINITY : year * monthsPerYear + (month - 1);
}

/** The position of the amount that starts last. */
export function latestStart(starts: AmountStart[]): number {
    return starts.reduce((latest, start, position) => (startIndex(start) >= startIndex(starts[latest]) ? position : latest), 0);
}

/** The last month an amount applies: the month before the next one starts, or null when nothing starts after it. */
export function lastMonthOf(starts: AmountStart[], position: number): { month: number; year: number } | null {
    const later = starts.map(startIndex).filter((index) => index > startIndex(starts[position]));

    if (later.length === 0) {
        return null;
    }

    const last = Math.min(...later) - 1;

    return { month: (last % monthsPerYear) + 1, year: Math.floor(last / monthsPerYear) };
}
