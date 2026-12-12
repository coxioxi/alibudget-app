import type { DateBounds } from "../hooks/useDateRangeBounds";
import type { Budget } from "../types/budget";
import type { Expense } from "../types/expense";
import { filterExpensesByDateRange } from "./categorySpending";
import { dayBefore, nthOccurrence } from "./recurringDates";
import { getTodayDate } from "./recurringExpense";

/**
 * The budget's current period: periods repeat from its start date (a monthly
 * budget starting Nov 5 runs Nov 5 – Dec 4, then Dec 5 – Jan 4, ...). Null
 * when the budget has no period yet, or its start date is still to come.
 */
export function getCurrentBudgetPeriod(
    budget: Budget,
    today = getTodayDate()
): DateBounds | null {
    const startDate = budget.startDate?.slice(0, 10);

    if (!budget.period || !startDate || startDate > today) {
        return null;
    }

    let n = 0;

    while (nthOccurrence(startDate, budget.period, n + 1) <= today) {
        n++;
    }

    return {
        startDate: nthOccurrence(startDate, budget.period, n),
        endDate: dayBefore(nthOccurrence(startDate, budget.period, n + 1)),
    };
}

export type BudgetStatus = "ok" | "warning" | "over";

// From this share of the limit on, a budget shows as close to it.
export const BUDGET_WARNING_RATIO = 0.8;

export type BudgetProgress = {
    period: DateBounds | null;
    // Spent in the current period; null when there's no period to count in.
    spent: number | null;
    limit: number | null;
    // spent / limit; null without a limit or period.
    ratio: number | null;
    // limit - spent (negative when over); null without a limit or period.
    remaining: number | null;
    status: BudgetStatus;
};

/**
 * How far along its limit a budget is in its current period. A category
 * budget counts its category's expenses; the general budget counts all.
 */
export function getBudgetProgress(
    budget: Budget,
    expenses: Expense[],
    today = getTodayDate()
): BudgetProgress {
    const period = getCurrentBudgetPeriod(budget, today);
    const limit = budget.amountLimit == null ? null : Number(budget.amountLimit);

    if (!period) {
        return { period, spent: null, limit, ratio: null, remaining: null, status: "ok" };
    }

    const budgetExpenses = budget.category
        ? expenses.filter((expense) => expense.category?.id === budget.category?.id)
        : expenses;

    // In cents to avoid floating point drift.
    const spentCents = filterExpensesByDateRange(budgetExpenses, period).reduce(
        (sum, expense) => sum + Math.round(Number(expense.amount) * 100),
        0
    );
    const spent = spentCents / 100;

    if (limit == null) {
        return { period, spent, limit, ratio: null, remaining: null, status: "ok" };
    }

    const ratio = limit > 0 ? spent / limit : null;
    const status: BudgetStatus =
        spent > limit ? "over" : ratio != null && ratio >= BUDGET_WARNING_RATIO ? "warning" : "ok";

    return {
        period,
        spent,
        limit,
        ratio,
        remaining: (Math.round(limit * 100) - spentCents) / 100,
        status,
    };
}

const GREEN = "#22c55e";
const AMBER = "#f59e0b";
const RED = "#dc2626";

// Where the bar starts warming up; it's fully amber at BUDGET_WARNING_RATIO.
const WARM_FROM = 0.5;

/**
 * The progress bar's color for a share of the limit, the same for every
 * budget: green below half, blending into amber by the warning point (80%),
 * then into red by the limit, and fully red past it. Blends in OKLab, which
 * keeps the in-between colors clean.
 */
export function getMeterColor(ratio: number | null): string {
    if (ratio == null || ratio < WARM_FROM) {
        return GREEN;
    }

    if (ratio >= 1) {
        return RED;
    }

    if (ratio < BUDGET_WARNING_RATIO) {
        const amber = ((ratio - WARM_FROM) / (BUDGET_WARNING_RATIO - WARM_FROM)) * 100;
        return `color-mix(in oklab, ${AMBER} ${amber.toFixed(1)}%, ${GREEN})`;
    }

    const red = ((ratio - BUDGET_WARNING_RATIO) / (1 - BUDGET_WARNING_RATIO)) * 100;
    return `color-mix(in oklab, ${RED} ${red.toFixed(1)}%, ${AMBER})`;
}
