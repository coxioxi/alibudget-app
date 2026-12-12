import type { Expense } from "../types/expense";

/** Total of the expenses' amounts, summed in cents to avoid floating point drift. */
export function sumExpenseAmounts(expenses: Expense[]): number {
    return (
        expenses.reduce(
            (sum, expense) => sum + Math.round(Number(expense.amount) * 100),
            0
        ) / 100
    );
}

export function formatCurrency(amount: number): string {
    return amount.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
    });
}
