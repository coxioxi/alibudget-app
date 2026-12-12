import type { Expense } from "../types/expense";
import { formatDate } from "./expenseDateRange";
import { getExpenseType } from "./expenseType";

/*
 * Fixed expense date rules. Dates are local calendar dates as "YYYY-MM-DD"
 * strings, which compare correctly as plain strings, so no timezone
 * conversion can move a date by a day.
 *
 * Moving a paid recurring expense to its next period is done by the backend
 * (ExpenseService) whenever expenses are loaded or updated.
 */

/** Today's local date, also sent to the backend as ?today=. */
export function getTodayDate(): string {
    return formatDate(new Date());
}

/** Unpaid fixed expense whose due date is before today (not on it). */
export function isOverdue(expense: Expense, today = getTodayDate()): boolean {
    return (
        getExpenseType(expense) === "FIXED" &&
        expense.paidDate == null &&
        expense.dueDate != null &&
        today > expense.dueDate.slice(0, 10)
    );
}
