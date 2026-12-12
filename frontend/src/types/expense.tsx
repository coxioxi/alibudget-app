import type { Category } from "./category";
// Matches the backend's ExpenseType enum.
export type ExpenseType =
    | "NON_FIXED"
    | "FIXED"
    | "CREDIT_CARD";

// Matches the backend's ExpenseFrequency enum.
export type ExpenseFrequency =
    | "WEEKLY"
    | "BIWEEKLY"
    | "MONTHLY";

export type ExpenseDateRange = 
| "Week" 
| "Month" 
| "Year"
| "All"
| "Custom";

export type Expense = {
    id: string;
    amount: number;
    category: Category;
    date: string | null;
    dueDate: string | null;
    description: string;
    // Null only for rows saved before the type existed.
    expenseType: ExpenseType | null;
    // The card a credit card expense belongs to; null for other types.
    creditCardId: string | null;
    // "YYYY-MM-DD" when paid, null when unpaid.
    paidDate: string | null;
    // Only used by fixed expenses; null otherwise.
    frequency: ExpenseFrequency | null;
    // First due date of a recurring schedule; managed by the backend.
    recurrenceStartDate: string | null;
    userId: string;
}

export type CreateExpenseRequest = {
    description: string;
    amount: number;
    category_id: string;
    date: string | null;
    dueDate: string | null;
    expenseType: ExpenseType;
    creditCardId: string | null;
    // "YYYY-MM-DD" when paid, null when unpaid.
    paidDate: string | null;
    frequency: ExpenseFrequency | null;
};

export type ExpenseTab = 
    | "Non-Fixed" 
    | "Fixed" 
    | "Credit Card";