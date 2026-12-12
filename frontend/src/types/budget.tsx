import type { Category } from "./category";

// Matches the backend's BudgetPeriod enum.
export type BudgetPeriod =
    | "DAILY"
    | "WEEKLY"
    | "BIWEEKLY"
    | "MONTHLY";

// A budget as returned by /api/budget. The system creates them: one per
// category, plus one general budget (category null) per account.
export type Budget = {
    id: string;
    userId: string;
    // Null for the general budget, which covers all spending.
    category: Category | null;
    // Null means no limit.
    amountLimit: number | null;
    name: string;
    // The spending period repeats from startDate; both null or both set.
    period: BudgetPeriod | null;
    startDate: string | null;
    active: boolean;
};

// What PATCH /api/budget/{id} accepts; it replaces all four fields.
export type UpdateBudgetRequest = {
    amountLimit: number | null;
    period: BudgetPeriod | null;
    startDate: string | null;
    active: boolean;
};
