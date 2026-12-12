import type { Expense, ExpenseTab, ExpenseType } from "../types/expense";

/** The type of expense each tab shows and creates. */
export function getExpenseTypeForTab(tab: ExpenseTab): ExpenseType {
    switch (tab) {
        case "Fixed":
            return "FIXED";

        case "Credit Card":
            return "CREDIT_CARD";

        case "Non-Fixed":
        default:
            return "NON_FIXED";
    }
}

/**
 * The expense's type. Rows saved before the type existed (and not yet
 * migrated) have none, so they're treated as non-fixed, like before.
 */
export function getExpenseType(expense: Expense): ExpenseType {
    return expense.expenseType ?? "NON_FIXED";
}
