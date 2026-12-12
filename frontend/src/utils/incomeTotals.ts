import type { DateBounds } from "../hooks/useDateRangeBounds";
import type { Income, IncomeFrequency } from "../types/income";
import { nthOccurrence } from "./recurringDates";
import { getTodayDate } from "./recurringExpense";

/*
 * An income is a recurring stream: one row with an amount, a start date and a
 * frequency. These helpers work out when it paid. Dates are local "YYYY-MM-DD"
 * strings, which compare correctly as plain strings.
 */

/** The n-th payment date (n = 0 is the start date); a one-off only has n = 0. */
function paymentDate(startDate: string, frequency: IncomeFrequency, n: number): string {
    return frequency === "ONCE" ? startDate : nthOccurrence(startDate, frequency, n);
}

/** Payment dates of one income within an inclusive range. */
export function getIncomePaymentDates(
    income: Income,
    startDate: string,
    endDate: string
): string[] {
    const firstPayment = income.date?.slice(0, 10);

    if (!firstPayment || firstPayment > endDate) {
        return [];
    }

    if (income.frequency === "ONCE") {
        return firstPayment >= startDate ? [firstPayment] : [];
    }

    const dates: string[] = [];

    for (let n = 0; ; n++) {
        const date = paymentDate(firstPayment, income.frequency, n);

        if (date > endDate) {
            break;
        }

        if (date >= startDate) {
            dates.push(date);
        }
    }

    return dates;
}

/**
 * Payments received in the selected range: from its start up to today, never
 * future ones. `bounds` null ("All") means since each income started.
 */
export function getIncomePaymentsReceived(
    income: Income,
    bounds: DateBounds | null,
    today = getTodayDate()
): string[] {
    const startDate = bounds?.startDate ?? "0000-01-01";
    const endDate = bounds && bounds.endDate < today ? bounds.endDate : today;

    return getIncomePaymentDates(income, startDate, endDate);
}

/** Total of one income's payments received in the range, in dollars. */
export function getIncomeReceivedAmount(
    income: Income,
    bounds: DateBounds | null,
    today = getTodayDate()
): number {
    const payments = getIncomePaymentsReceived(income, bounds, today).length;

    // In cents to avoid floating point drift.
    return (Math.round(Number(income.amount) * 100) * payments) / 100;
}

/** Total income received in the range, across all incomes. */
export function getIncomeTotalForRange(
    incomes: Income[],
    bounds: DateBounds | null,
    today = getTodayDate()
): number {
    const cents = incomes.reduce(
        (sum, income) => sum + Math.round(getIncomeReceivedAmount(income, bounds, today) * 100),
        0
    );

    return cents / 100;
}

/** The next payment after today, or null if there are none (a past one-off). */
export function getNextIncomePaymentDate(income: Income, today = getTodayDate()): string | null {
    const firstPayment = income.date?.slice(0, 10);

    if (!firstPayment) {
        return null;
    }

    if (income.frequency === "ONCE") {
        return firstPayment > today ? firstPayment : null;
    }

    for (let n = 0; ; n++) {
        const date = paymentDate(firstPayment, income.frequency, n);

        if (date > today) {
            return date;
        }
    }
}
