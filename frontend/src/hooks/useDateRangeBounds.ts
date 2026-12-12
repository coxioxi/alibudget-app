import { useMemo } from "react";
import type { ExpenseDateRange } from "../types/expense";
import { getDateBounds } from "../utils/expenseDateRange";

export type DateBounds = { startDate: string; endDate: string };

/**
 * Resolves a date range selection into inclusive "YYYY-MM-DD" bounds,
 * mirroring the backend's `date BETWEEN startDate AND endDate`. `dateBounds`
 * is null for "All" (no limit). `dateRangeError` is set while a Custom range
 * is incomplete or backwards; callers should show nothing in that case.
 */
export function useDateRangeBounds(
    dateRange: ExpenseDateRange,
    customStartDate: string,
    customEndDate: string
): { dateBounds: DateBounds | null; dateRangeError: string } {
    return useMemo(() => {
        if (dateRange === "All") {
            return { dateBounds: null, dateRangeError: "" };
        }

        const bounds =
            dateRange === "Custom"
                ? { startDate: customStartDate, endDate: customEndDate }
                : getDateBounds(dateRange);

        if (!bounds.startDate || !bounds.endDate) {
            return {
                dateBounds: bounds,
                dateRangeError: "Select a start and end date.",
            };
        }

        if (bounds.startDate > bounds.endDate) {
            return {
                dateBounds: bounds,
                dateRangeError: "Start date must be before end date.",
            };
        }

        return { dateBounds: bounds, dateRangeError: "" };
    }, [dateRange, customStartDate, customEndDate]);
}
