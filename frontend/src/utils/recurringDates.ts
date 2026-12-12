import { formatDate } from "./expenseDateRange";

/*
 * Repeating dates (income payments, budget periods). Dates are local
 * "YYYY-MM-DD" strings, which compare correctly as plain strings.
 */

export type RepeatFrequency = "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY";

function toDateParts(date: string) {
    const [year, month, day] = date.slice(0, 10).split("-").map(Number);
    return { year, month, day };
}

function daysInMonth(year: number, month: number): number {
    // Day 0 of the following month is the last day of `month` (1-based).
    return new Date(year, month, 0).getDate();
}

/**
 * The n-th date of a schedule starting on `startDate` (n = 0 is the start
 * date). Always counted from the start date, so monthly dates don't drift:
 * Jan 31 gives Feb 28, then Mar 31. new Date() rolls overflowing days into
 * the next month, which is what the daily and weekly steps need.
 */
export function nthOccurrence(
    startDate: string,
    frequency: RepeatFrequency,
    n: number
): string {
    const { year, month, day } = toDateParts(startDate);

    switch (frequency) {
        case "DAILY":
            return formatDate(new Date(year, month - 1, day + n));

        case "WEEKLY":
            return formatDate(new Date(year, month - 1, day + 7 * n));

        case "BIWEEKLY":
            return formatDate(new Date(year, month - 1, day + 14 * n));

        case "MONTHLY": {
            const monthIndex = month - 1 + n;
            const targetYear = year + Math.floor(monthIndex / 12);
            const targetMonth = (monthIndex % 12) + 1;
            const targetDay = Math.min(day, daysInMonth(targetYear, targetMonth));
            return formatDate(new Date(targetYear, targetMonth - 1, targetDay));
        }
    }
}

/** The day before a "YYYY-MM-DD" date. */
export function dayBefore(date: string): string {
    const { year, month, day } = toDateParts(date);
    return formatDate(new Date(year, month - 1, day - 1));
}
