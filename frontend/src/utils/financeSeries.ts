import type { DateBounds } from "../hooks/useDateRangeBounds";
import type { Budget } from "../types/budget";
import type { Expense } from "../types/expense";
import type { Income } from "../types/income";
import { formatDate } from "./expenseDateRange";
import { getIncomePaymentDates } from "./incomeTotals";
import { nthOccurrence } from "./recurringDates";
import { getTodayDate } from "./recurringExpense";

/*
 * The numbers behind the overview graph: income, expenses and the budget per
 * day or month. Dates are local "YYYY-MM-DD" strings, which compare correctly
 * as plain strings.
 */

// Ranges up to this many days are drawn per day; longer ones per month.
export const MAX_DAY_BUCKETS = 62;

export type ChartBucket = {
    startDate: string;
    endDate: string;
    kind: "day" | "month";
};

export type FinancePoint = ChartBucket & {
    income: number;
    expenses: number;
    // Planned spending for the bucket; null when no budget is active with a limit.
    budget: number | null;
};

export type FinanceTotals = {
    income: number;
    expenses: number;
    net: number;
};

function toUtcDay(date: string): number {
    const [year, month, day] = date.slice(0, 10).split("-").map(Number);
    return Date.UTC(year, month - 1, day) / 86_400_000;
}

/** Whole days from `a` to `b` (b − a); safe across daylight saving changes. */
function daysBetween(a: string, b: string): number {
    return toUtcDay(b) - toUtcDay(a);
}

function addDays(date: string, days: number): string {
    const [year, month, day] = date.split("-").map(Number);
    return formatDate(new Date(year, month - 1, day + days));
}

function lastDayOfMonth(date: string): string {
    const [year, month] = date.split("-").map(Number);
    return formatDate(new Date(year, month, 0));
}

const maxDate = (a: string, b: string) => (a > b ? a : b);
const minDate = (a: string, b: string) => (a < b ? a : b);

/**
 * The range to draw: the selected bounds, or for "All" (null) from the
 * earliest expense or income to today. Never past today.
 */
export function getChartRange(
    dateBounds: DateBounds | null,
    expenses: Expense[],
    incomes: Income[],
    today = getTodayDate()
): DateBounds | null {
    let startDate = dateBounds?.startDate;

    if (!startDate) {
        const dates = [
            ...expenses.map((expense) => expense.date?.slice(0, 10)),
            ...incomes.map((income) => income.date?.slice(0, 10)),
        ].filter((date): date is string => Boolean(date) && date! <= today);

        startDate = dates.length > 0 ? dates.reduce(minDate) : today;
    }

    const endDate = minDate(dateBounds?.endDate ?? today, today);

    return startDate <= endDate ? { startDate, endDate } : null;
}

/** One bucket per day for short ranges, otherwise per month (ends clipped to the range). */
export function getChartBuckets(range: DateBounds): ChartBucket[] {
    const buckets: ChartBucket[] = [];

    if (daysBetween(range.startDate, range.endDate) + 1 <= MAX_DAY_BUCKETS) {
        for (let date = range.startDate; date <= range.endDate; date = addDays(date, 1)) {
            buckets.push({ startDate: date, endDate: date, kind: "day" });
        }

        return buckets;
    }

    let monthStart = `${range.startDate.slice(0, 7)}-01`;

    while (monthStart <= range.endDate) {
        buckets.push({
            startDate: maxDate(monthStart, range.startDate),
            endDate: minDate(lastDayOfMonth(monthStart), range.endDate),
            kind: "month",
        });
        monthStart = addDays(lastDayOfMonth(monthStart), 1);
    }

    return buckets;
}

/**
 * Spreads a budget's limit evenly over the days of each of its periods and
 * adds each bucket's share, in cents. A monthly $500 budget adds exactly
 * $500 to a month bucket matching its period, and $500 ÷ 30 to one day.
 */
function addBudgetCents(budget: Budget, buckets: ChartBucket[], cents: number[]) {
    const firstPeriodStart = budget.startDate?.slice(0, 10);

    if (!budget.period || !firstPeriodStart || budget.amountLimit == null || buckets.length === 0) {
        return;
    }

    const limitCents = Math.round(Number(budget.amountLimit) * 100);
    const rangeStart = buckets[0].startDate;
    const rangeEnd = buckets[buckets.length - 1].endDate;
    let bucketIndex = 0;

    for (let n = 0; ; n++) {
        const periodStart = nthOccurrence(firstPeriodStart, budget.period, n);

        if (periodStart > rangeEnd) {
            break;
        }

        const periodEnd = addDays(nthOccurrence(firstPeriodStart, budget.period, n + 1), -1);

        if (periodEnd < rangeStart) {
            continue;
        }

        const centsPerDay = limitCents / (daysBetween(periodStart, periodEnd) + 1);

        // Buckets are in order; skip those that end before this period.
        while (bucketIndex < buckets.length && buckets[bucketIndex].endDate < periodStart) {
            bucketIndex++;
        }

        for (let i = bucketIndex; i < buckets.length && buckets[i].startDate <= periodEnd; i++) {
            const overlapStart = maxDate(buckets[i].startDate, periodStart);
            const overlapEnd = minDate(buckets[i].endDate, periodEnd);
            cents[i] += centsPerDay * (daysBetween(overlapStart, overlapEnd) + 1);
        }
    }
}

/**
 * Income received, expenses and the budget for each bucket. The budget is
 * the total of the active category budgets; the active general budget covers
 * all spending, so it's never added on top of them: each bucket uses
 * whichever of the two is larger.
 */
export function getFinanceSeries(
    buckets: ChartBucket[],
    expenses: Expense[],
    incomes: Income[],
    budgets: Budget[]
): FinancePoint[] {
    if (buckets.length === 0) {
        return [];
    }

    const keyOf = (date: string) => (buckets[0].kind === "day" ? date : date.slice(0, 7));
    const indexByKey = new Map(buckets.map((bucket, index) => [keyOf(bucket.startDate), index]));
    const rangeStart = buckets[0].startDate;
    const rangeEnd = buckets[buckets.length - 1].endDate;

    // In cents to avoid floating point drift.
    const expenseCents = new Array<number>(buckets.length).fill(0);
    for (const expense of expenses) {
        const date = expense.date?.slice(0, 10);

        if (date && date >= rangeStart && date <= rangeEnd) {
            const index = indexByKey.get(keyOf(date));

            if (index !== undefined) {
                expenseCents[index] += Math.round(Number(expense.amount) * 100);
            }
        }
    }

    const incomeCents = buckets.map((bucket) =>
        incomes.reduce(
            (sum, income) =>
                sum +
                Math.round(Number(income.amount) * 100) *
                    getIncomePaymentDates(income, bucket.startDate, bucket.endDate).length,
            0
        )
    );

    const activeWithLimit = budgets.filter((budget) => budget.active && budget.amountLimit != null);
    const categoryCents = new Array<number>(buckets.length).fill(0);
    const generalCents = new Array<number>(buckets.length).fill(0);

    for (const budget of activeWithLimit) {
        addBudgetCents(budget, buckets, budget.category ? categoryCents : generalCents);
    }

    return buckets.map((bucket, i) => ({
        ...bucket,
        income: incomeCents[i] / 100,
        expenses: expenseCents[i] / 100,
        budget:
            activeWithLimit.length === 0
                ? null
                : Math.round(Math.max(categoryCents[i], generalCents[i])) / 100,
    }));
}

/** Income, expenses and net (income − expenses) over the whole range. */
export function getFinanceTotals(points: FinancePoint[]): FinanceTotals {
    const incomeCents = points.reduce((sum, point) => sum + Math.round(point.income * 100), 0);
    const expenseCents = points.reduce((sum, point) => sum + Math.round(point.expenses * 100), 0);

    return {
        income: incomeCents / 100,
        expenses: expenseCents / 100,
        net: (incomeCents - expenseCents) / 100,
    };
}
