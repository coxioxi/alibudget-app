import type { ExpenseDateRange } from "../types/expense";

/**
 * Formats a Date as a `YYYY-MM-DD` string using the user's LOCAL time zone.
 *
 * We build the string manually instead of using `toISOString()` because
 * `toISOString()` converts to UTC, which can shift the date by a day
 * depending on the user's time zone.
 *
 * @param date - The date to format.
 * @returns A string like "2025-03-09".
 */
export function formatDate(date: Date): string {
    const year = date.getFullYear();
    // getMonth() is zero-based, so add 1. padStart keeps two digits ("03").
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

/**
 * Calculates the start and end dates for the preset ranges ("Week"/"Month"/"Year").
 *
 * - "Week":  Monday of the current week through today.
 * - "Month": the 1st of the current month through today.
 * - "Year":  January 1st of the current year through today.
 *
 * The end date is always today. "Custom" is handled by the caller using
 * the user's date inputs, so it falls through here with start === today.
 *
 * @param dateRange - The selected preset range.
 * @returns An object with `startDate` and `endDate` as `YYYY-MM-DD` strings.
 */
export function getDateBounds(dateRange: ExpenseDateRange) {
    const today = new Date();
    // Copy today so modifying `start` doesn't mutate `today`.
    const start = new Date(today);

    if (dateRange === "Week") {
        // JS getDay(): Sunday = 0 ... Saturday = 6.
        // (day + 6) % 7 shifts it so Monday = 0 ... Sunday = 6,
        // giving the number of days since the most recent Monday.
        const daysSinceMonday = (today.getDay() + 6) % 7;
        start.setDate(today.getDate() - daysSinceMonday);
    } else if (dateRange === "Month") {
        // Jump back to the first day of the current month.
        start.setDate(1);
    } else if (dateRange === "Year") {
        // Jump back to the first day of the current year.
        start.setMonth(0, 1);
    }

    return {
        startDate: formatDate(start),
        endDate: formatDate(today),
    };
}

/**
 * The whole current period for "Week" (Monday to Sunday), "Month" and
 * "Year", unlike getDateBounds, which stops at today. Used for due dates,
 * which can be later in the period. null for "All" and "Custom".
 */
export function getPeriodBounds(dateRange: ExpenseDateRange) {
    const today = new Date();
    const start = new Date(today);
    const end = new Date(today);

    if (dateRange === "Week") {
        const daysSinceMonday = (today.getDay() + 6) % 7;
        start.setDate(today.getDate() - daysSinceMonday);
        end.setDate(start.getDate() + 6);
    } else if (dateRange === "Month") {
        start.setDate(1);
        // Day 0 of next month is the last day of this month.
        end.setMonth(today.getMonth() + 1, 0);
    } else if (dateRange === "Year") {
        start.setMonth(0, 1);
        end.setMonth(11, 31);
    } else {
        return null;
    }

    return {
        startDate: formatDate(start),
        endDate: formatDate(end),
    };
}

/**
 * Formats a "YYYY-MM-DD" date for display, like "Nov 5, 2026". Parsed as a
 * local date so it can't shift by a day; unparseable input is returned as is.
 */
export function formatDisplayDate(date: string): string {
    const parsedDate = new Date(`${date.slice(0, 10)}T00:00:00`);

    if (Number.isNaN(parsedDate.getTime())) {
        return date;
    }

    return parsedDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

/** How a date range is described in the UI, like "This month". */
export function getRangeLabel(dateRange: ExpenseDateRange): string {
    switch (dateRange) {
        case "Week":
            return "This week";
        case "Month":
            return "This month";
        case "Year":
            return "This year";
        case "All":
            return "All time";
        case "Custom":
            return "Selected period";
        default:
            return dateRange;
    }
}
