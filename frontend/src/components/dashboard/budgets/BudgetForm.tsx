import { useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import type { Budget, BudgetPeriod } from "../../../types/budget";
import "../../shared/forms.css";
import { saveBudget } from "./budgetApi";
import "./BudgetItem.css";

interface BudgetFormProps {
    budget: Budget;
    onClose: () => void;
    onBudgetSaved: (budget: Budget) => void;
}

/**
 * Edits a budget. Budgets are created by the system, so only the limit,
 * period, start date and active switch can change here.
 */
function BudgetForm({ budget, onClose, onBudgetSaved }: BudgetFormProps) {
    const { session } = UserAuth();

    const [amountLimit, setAmountLimit] = useState(
        budget.amountLimit != null ? String(budget.amountLimit) : ""
    );
    const [period, setPeriod] = useState<BudgetPeriod | "">(budget.period ?? "");
    const [startDate, setStartDate] = useState(budget.startDate ?? "");
    const [active, setActive] = useState(budget.active);
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        if (!session) {
            setError("Please sign in before editing a budget.");
            return;
        }

        const limit = amountLimit === "" ? null : Number(amountLimit);

        if (limit !== null && (!Number.isFinite(limit) || limit <= 0)) {
            setError("Enter a limit greater than zero, or leave it empty for no limit.");
            return;
        }

        if (Boolean(period) !== Boolean(startDate)) {
            setError("Choose a period and a start date together, or leave both empty.");
            return;
        }

        // Progress is measured per period, so a limit needs one.
        if (limit !== null && !period) {
            setError("A limit needs a period and a start date.");
            return;
        }

        setIsSubmitting(true);
        try {
            const savedBudget = await saveBudget(session.access_token, budget.id, {
                amountLimit: limit,
                period: period || null,
                startDate: startDate || null,
                active,
            });

            onBudgetSaved(savedBudget);
            onClose();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to save the budget.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form className="expense-form" onSubmit={handleSubmit}>
            <h2>Edit {budget.category ? budget.name : "General"} Budget</h2>

            <label htmlFor="budget-limit">Limit:</label>
            <input
                id="budget-limit"
                type="number"
                name="amountLimit"
                min="0.01"
                step="0.01"
                value={amountLimit}
                onChange={(e) => setAmountLimit(e.target.value)}
                placeholder="No limit"
            />

            <label htmlFor="budget-period">Period:</label>
            <select
                id="budget-period"
                name="period"
                value={period}
                onChange={(e) => setPeriod(e.target.value as BudgetPeriod | "")}
            >
                <option value="">None</option>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="BIWEEKLY">Biweekly</option>
                <option value="MONTHLY">Monthly</option>
            </select>

            {/* Each period starts on this date, then repeats. */}
            <label htmlFor="budget-start-date">Starts:</label>
            <input
                id="budget-start-date"
                type="date"
                name="startDate"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
            />

            <label htmlFor="budget-active">Active:</label>
            <input
                id="budget-active"
                type="checkbox"
                name="active"
                className="budget-form-checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
            />

            {error && (
                <p className="expense-form-error" role="alert">
                    {error}
                </p>
            )}

            <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving..." : "Save Changes"}
            </button>
        </form>
    );
}

export default BudgetForm;
