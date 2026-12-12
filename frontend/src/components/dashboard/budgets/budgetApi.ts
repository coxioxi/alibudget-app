import { API_BASE } from "../../../config";
import type { Budget, UpdateBudgetRequest } from "../../../types/budget";

/**
 * Saves a budget through PATCH /api/budget/{id}. The request replaces all of
 * the editable fields, so callers send the whole set. Throws with the
 * backend's reason when it rejects the change.
 */
export async function saveBudget(
    accessToken: string,
    budgetId: string,
    request: UpdateBudgetRequest
): Promise<Budget> {
    const response = await fetch(`${API_BASE}/api/budget/${budgetId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(request),
    });

    if (!response.ok) {
        // Spring puts the reason in "message" when it's configured to send it.
        const body = await response.json().catch(() => null);
        throw new Error(body?.message || "Failed to save the budget.");
    }

    return response.json();
}

/** The editable fields of a budget, with `changes` applied. */
export function toUpdateRequest(
    budget: Budget,
    changes: Partial<UpdateBudgetRequest> = {}
): UpdateBudgetRequest {
    return {
        amountLimit: budget.amountLimit,
        period: budget.period,
        startDate: budget.startDate,
        active: budget.active,
        ...changes,
    };
}
