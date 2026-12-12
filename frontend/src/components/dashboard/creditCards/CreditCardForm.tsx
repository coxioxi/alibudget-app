import { API_BASE } from "../../../config";
import { useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import type { CreditCard, SaveCreditCardRequest } from "../../../types/creditCard";
import "../../shared/forms.css";

interface CreditCardFormProps {
    onClose: () => void;
    // Called with the card the backend saved, for both create and edit.
    onCreditCardSaved: (creditCard: CreditCard) => void;
    // When provided, the form edits this card instead of creating a new one.
    creditCard?: CreditCard;
}

function CreditCardForm({
    onClose,
    onCreditCardSaved,
    creditCard: creditCardToEdit,
}: CreditCardFormProps) {
    const { session } = UserAuth();

    const isEditing = creditCardToEdit !== undefined;

    const [bankName, setBankName] = useState(creditCardToEdit?.bankName ?? "");
    const [creditLimit, setCreditLimit] = useState(
        creditCardToEdit?.creditLimit != null ? String(creditCardToEdit.creditLimit) : ""
    );
    const [dueDate, setDueDate] = useState(creditCardToEdit?.dueDate ?? "");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        if (!session) {
            setError(
                isEditing
                    ? "Please sign in before editing a credit card."
                    : "Please sign in before adding a credit card."
            );
            return;
        }

        const trimmedName = bankName.trim();

        if (!trimmedName) {
            setError("Please enter a name for the credit card.");
            return;
        }

        const parsedLimit = creditLimit === "" ? null : Number(creditLimit);

        if (parsedLimit !== null && (!Number.isFinite(parsedLimit) || parsedLimit < 0)) {
            setError("Please enter a credit limit of zero or more, or leave it empty.");
            return;
        }

        const request: SaveCreditCardRequest = {
            // PATCH /api/creditCard finds the card by the id in the body.
            ...(creditCardToEdit ? { id: creditCardToEdit.id } : {}),
            bankName: trimmedName,
            creditLimit: parsedLimit,
            dueDate: dueDate || null,
        };

        setIsSubmitting(true);
        try {
            const response = await fetch(
                `${API_BASE}/api/creditCard`,
                {
                    method: creditCardToEdit ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify(request),
                }
            );

            if (!response.ok) {
                throw new Error(
                    isEditing
                        ? "Failed to update credit card."
                        : "Failed to create credit card."
                );
            }

            const savedCreditCard: CreditCard = await response.json();
            onCreditCardSaved(savedCreditCard);
            onClose();
        } catch {
            setError(
                isEditing
                    ? "Failed to update credit card. Please try again."
                    : "Failed to create credit card. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form className="expense-form" onSubmit={handleSubmit}>
            <h2>{isEditing ? "Edit Credit Card" : "Add Credit Card"}</h2>

            <label htmlFor="credit-card-name">Name:</label>
            <input
                id="credit-card-name"
                type="text"
                name="bankName"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                maxLength={255}
                placeholder="e.g. Chase Freedom"
                required
            />

            <label htmlFor="credit-card-limit">Limit:</label>
            <input
                id="credit-card-limit"
                type="number"
                name="creditLimit"
                min="0"
                step="0.01"
                value={creditLimit}
                onChange={(e) => setCreditLimit(e.target.value)}
                placeholder="Optional"
            />

            <label htmlFor="credit-card-due-date">Due Date:</label>
            <input
                id="credit-card-due-date"
                type="date"
                name="dueDate"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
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
                    : isSubmitting ? "Adding..." : "Add Credit Card"}
            </button>
        </form>
    );
}

export default CreditCardForm;
