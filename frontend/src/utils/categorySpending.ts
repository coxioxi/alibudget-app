import type { DateBounds } from "../hooks/useDateRangeBounds";
import type { Category } from "../types/category";
import type { Expense } from "../types/expense";

/**
 * Expenses dated within the range (inclusive), mirroring the backend's
 * `date BETWEEN startDate AND endDate`. `dateBounds` null ("All") keeps every
 * expense; with a range, undated expenses never match.
 */
export function filterExpensesByDateRange(
    expenses: Expense[],
    dateBounds: DateBounds | null
): Expense[] {
    if (!dateBounds) {
        return expenses;
    }

    return expenses.filter((expense) => {
        if (!expense.date) {
            return false;
        }

        // LocalDate arrives as YYYY-MM-DD, so string comparison is safe.
        const expenseDate = expense.date.slice(0, 10);

        return expenseDate >= dateBounds.startDate && expenseDate <= dateBounds.endDate;
    });
}

export type CategorySpending = {
    category: Category;
    // In dollars.
    total: number;
    // Fraction of all spending, 0..1.
    share: number;
};

/**
 * Spending per category, largest first. Categories with nothing spent are
 * left out, as are expenses whose category isn't in `categories`.
 */
export function getCategorySpending(
    expenses: Expense[],
    categories: Category[]
): CategorySpending[] {
    // In cents to avoid floating point drift.
    const centsByCategory = new Map<string, number>();

    for (const expense of expenses) {
        const categoryId = expense.category?.id;

        if (categoryId) {
            centsByCategory.set(
                categoryId,
                (centsByCategory.get(categoryId) ?? 0) + Math.round(Number(expense.amount) * 100)
            );
        }
    }

    const spending = categories
        .map((category) => ({ category, cents: centsByCategory.get(category.id) ?? 0 }))
        .filter(({ cents }) => cents > 0);

    const totalCents = spending.reduce((sum, { cents }) => sum + cents, 0);

    return spending
        .map(({ category, cents }) => ({
            category,
            total: cents / 100,
            share: cents / totalCents,
        }))
        .sort((a, b) => b.total - a.total || a.category.name.localeCompare(b.category.name));
}
