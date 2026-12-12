import { API_BASE } from "../../../config";
import { useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import type { CreateIncomeRequest, Income, IncomeFrequency } from "../../../types/income";
import "../../shared/forms.css";

interface IncomeFormProps {
    onClose: () => void;
    // Called with the income the backend saved, for both create and edit.
    onIncomeSaved: (income: Income) => void;
    // Used to catch duplicate sources: each source can only exist once, and
    // the backend returns the existing income instead of an error.
    existingIncomes: Income[];
    // When provided, the form edits this income instead of creating a new one.
    income?: Income;
}

/** Form for adding or editing an income (a recurring stream of payments). */
function IncomeForm({
    onClose,
    onIncomeSaved,
    existingIncomes,
    income: incomeToEdit,
}: IncomeFormProps) {
    const { session } = UserAuth();

    const isEditing = incomeToEdit !== undefined;

    const [source, setSource] = useState(incomeToEdit?.source ?? "");
    const [amount, setAmount] = useState(
        incomeToEdit ? String(incomeToEdit.amount) : ""
    );
    const [frequency, setFrequency] = useState<IncomeFrequency>(
        incomeToEdit?.frequency ?? "MONTHLY"
    );
    const [date, setDate] = useState(incomeToEdit?.date ?? "");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        if (!session) {
            setError(
                isEditing
                    ? "Please sign in before editing an income."
                    : "Please sign in before adding an income."
            );
            return;
        }

        const trimmedSource = source.trim();

        if (!trimmedSource) {
            setError("Please enter where this income comes from.");
            return;
        }

        const parsedAmount = Number(amount);

        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            setError("Please enter an amount greater than zero.");
            return;
        }

        const otherIncomes = existingIncomes.filter(
            (existing) => existing.id !== incomeToEdit?.id
        );

        if (otherIncomes.some((existing) => existing.source === trimmedSource)) {
            setError(`An income named "${trimmedSource}" already exists.`);
            return;
        }

        const request: CreateIncomeRequest = {
            source: trimmedSource,
            amount: parsedAmount,
            frequency,
            date,
        };

        setIsSubmitting(true);
        try {
            const response = await fetch(
                incomeToEdit
                    ? `${API_BASE}/api/income/${incomeToEdit.id}`
                    : `${API_BASE}/api/income`,
                {
                    method: incomeToEdit ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify(request),
                }
            );

            if (!response.ok) {
                throw new Error(
                    isEditing ? "Failed to update income." : "Failed to create income."
                );
            }

            const savedIncome: Income = await response.json();

            if (otherIncomes.some((existing) => existing.id === savedIncome.id)) {
                setError(`An income named "${trimmedSource}" already exists.`);
                return;
            }

            onIncomeSaved(savedIncome);
            onClose();
        } catch {
            setError(
                isEditing
                    ? "Failed to update income. Please try again."
                    : "Failed to create income. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form className="expense-form" onSubmit={handleSubmit}>
            <h2>{isEditing ? "Edit Income" : "Add Income"}</h2>

            <label htmlFor="income-source">Source:</label>
            <input
                id="income-source"
                type="text"
                name="source"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                maxLength={255}
                placeholder="e.g. Salary"
                required
            />

            <label htmlFor="income-amount">Amount:</label>
            <input
                id="income-amount"
                type="number"
                name="amount"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
            />

            <label htmlFor="income-frequency">Frequency:</label>
            <select
                id="income-frequency"
                name="frequency"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as IncomeFrequency)}
                required
            >
                <option value="ONCE">Once</option>
                <option value="WEEKLY">Weekly</option>
                <option value="BIWEEKLY">Biweekly</option>
                <option value="MONTHLY">Monthly</option>
            </select>

            {/* For a recurring income this is the first payment; later ones
                follow from it. */}
            <label htmlFor="income-date">
                {frequency === "ONCE" ? "Date:" : "First payment:"}
            </label>
            <input
                id="income-date"
                type="date"
                name="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
            />

            {error && (
                <p className="expense-form-error" role="alert">
                    {error}
                </p>
            )}

            <button type="submit" disabled={isSubmitting}>
                {isEditing
                    ? isSubmitting ? "Saving..." : "Save Changes"
                    : isSubmitting ? "Adding..." : "Add Income"}
            </button>
        </form>
    );
}

export default IncomeForm;
