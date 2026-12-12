import { API_BASE } from "../../../config";
import { useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import type { Category } from "../../../types/category";
import type {
    CreateExpenseRequest,
    Expense,
    ExpenseFrequency,
    ExpenseTab,
} from "../../../types/expense";
import { isUndefinedCategory } from "../../../utils/category";
import { getTodayDate } from "../../../utils/recurringExpense";
import { getExpenseType, getExpenseTypeForTab } from "../../../utils/expenseType";
import CategoryForm from "../categories/CategoryForm";
import "../../shared/forms.css";
import "../../shared/modal.css";
import "./ExpenseForm.css";

// Dropdown value for the "+ Add Category" action; never submitted as a category.
const ADD_CATEGORY_OPTION = "__add-category__";


interface ExpenseFormProps {
    onClose: () => void;
    onExpenseCreated?: () => Promise<void>;
    activeTab: ExpenseTab;
    // When provided, the form edits this expense instead of creating a new one.
    expense?: Expense;
    onExpenseUpdated?: (updatedExpense: Expense) => void;
    // Categories come from the details window so new ones show up right away.
    categories: Category[];
    loadingCategories: boolean;
    categoryError: string;
    onCategoryCreated?: (category: Category) => void;
    // The card a new credit card expense is added to (the selected card).
    creditCardId?: string | null;
    // Pre-fills a new expense's due date (the selected card's due date).
    defaultDueDate?: string;
}

function ExpenseForm({
    onClose,
    onExpenseCreated,
    activeTab,
    expense: expenseToEdit,
    onExpenseUpdated,
    categories,
    loadingCategories,
    categoryError,
    onCategoryCreated,
    creditCardId: newExpenseCreditCardId = null,
    defaultDueDate = "",
}: ExpenseFormProps) {
    const { session } = UserAuth();

    const isEditing = expenseToEdit !== undefined;

    // An edited expense keeps its own type; a new one takes the tab's type.
    const expenseType = expenseToEdit
        ? getExpenseType(expenseToEdit)
        : getExpenseTypeForTab(activeTab);
    // Credit card expenses have a purchase date so the date range filters them.
    const showDate = expenseType === "NON_FIXED" || expenseType === "CREDIT_CARD";
    const showDueDate = expenseType === "FIXED" || expenseType === "CREDIT_CARD";
    // Frequency only applies to fixed expenses.
    const showFrequency = expenseType === "FIXED";

    const [description, setDescription] = useState(
        expenseToEdit?.description ?? ""
    );
    const [amount, setAmount] = useState(
        expenseToEdit ? String(expenseToEdit.amount) : ""
    );
    const [categoryId, setCategoryId] = useState(
        expenseToEdit?.category?.id ?? ""
    );
    const [date, setDate] = useState(expenseToEdit?.date ?? "");
    const [dueDate, setDueDate] = useState(
        expenseToEdit ? expenseToEdit.dueDate ?? "" : defaultDueDate
    );
    const [frequency, setFrequency] = useState<ExpenseFrequency | "">(
        expenseToEdit?.frequency ?? ""
    );

    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showCategoryForm, setShowCategoryForm] = useState(false);

    // The backend requires a category, so "Undefined" is the real category
    // Dashboard.tsx creates for every user, listed after the others.
    const undefinedCategory = categories.find(isUndefinedCategory);
    const orderedCategories = [
        ...categories.filter((category) => !isUndefinedCategory(category)),
        ...(undefinedCategory ? [undefinedCategory] : []),
    ];

    // Until the user picks something, default to Undefined. Derived rather
    // than stored so it also works when categories finish loading later.
    const selectedCategoryId = categoryId || undefinedCategory?.id || "";

    function handleCategoryCreated(category: Category) {
        onCategoryCreated?.(category);
        setCategoryId(category.id);
    }

    const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
        e.preventDefault();
        setError("");

        if (!session) {
            setError(
                isEditing
                    ? "Please sign in before editing an expense."
                    : "Please sign in before adding an expense."
            );
            return;
        }

        const parsedAmount = Number(amount);

        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
            setError("Please enter an amount greater than zero.");
            return;
        }

        if (showFrequency && !frequency) {
            setError("Please select how often this expense repeats.");
            return;
        }

        // Fixed and credit card expenses keep their paid date; the paid
        // checkbox is what changes it.
        const keptPaidDate = expenseToEdit?.paidDate ?? null;

        const expense: CreateExpenseRequest = {
            description: description.trim(),
            amount: parsedAmount,
            category_id: selectedCategoryId,
            // A fixed expense has no date field: its date is its paid date, so
            // it shows up in the date range it was paid in.
            date: showDate ? date || null : keptPaidDate,
            dueDate: showDueDate ? dueDate || null : null,
            expenseType,
            // Non-fixed expenses are paid on their expense date.
            paidDate: expenseType === "NON_FIXED" ? date || null : keptPaidDate,
            // Other types keep whatever the backend already has (normally null).
            frequency: showFrequency
                ? frequency || null
                : expenseToEdit?.frequency ?? null,
            // Credit card expenses stay on their card; other types have none.
            creditCardId:
                expenseType === "CREDIT_CARD"
                    ? expenseToEdit
                        ? expenseToEdit.creditCardId
                        : newExpenseCreditCardId
                    : null,
        };

        setIsSubmitting(true);
        try {
            const response = await fetch(
                expenseToEdit
                    ? `${API_BASE}/api/expense/${expenseToEdit.id}?today=${getTodayDate()}`
                    : `${API_BASE}/api/expense`,
                {
                    method: expenseToEdit ? "PATCH" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify({
                        description: expense.description,
                        amount: expense.amount,
                        categoryId: expense.category_id,
                        date: expense.date,
                        expenseType: expense.expenseType,
                        creditCardId: expense.creditCardId,
                        paidDate: expense.paidDate,
                        dueDate: expense.dueDate,
                        frequency: expense.frequency,
                    }),
                }
            );

            if (!response.ok) {
                throw new Error(
                    isEditing
                        ? "Failed to update expense."
                        : "Failed to create expense."
                );
            }

            if (expenseToEdit) {
                // The PATCH endpoint returns the saved expense.
                const updatedExpense: Expense = await response.json();
                onExpenseUpdated?.(updatedExpense);
            } else {
                await onExpenseCreated?.();
            }

            onClose();
        } catch {
            setError(
                isEditing
                    ? "Failed to update expense. Please try again."
                    : "Failed to create expense. Please try again."
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <>
            <form className="expense-form" onSubmit={handleSubmit}>
                <h2>{isEditing ? "Edit Expense" : "Add Expense"}</h2>

                <label htmlFor="expense-amount">Amount:</label>
                <input
                    id="expense-amount"
                    type="number"
                    name="amount"
                    min="0.01"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                />

                <label htmlFor="expense-description">Description:</label>
                <input
                    id="expense-description"
                    type="text"
                    name="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    maxLength={255}
                    required
                />

                <label htmlFor="expense-category">Category:</label>
                <select
                    id="expense-category"
                    name="category"
                    value={selectedCategoryId}
                    onChange={(e) => {
                        // Leave the selection unchanged; the category form sets it
                        // once a new category is created.
                        if (e.target.value === ADD_CATEGORY_OPTION) {
                            setShowCategoryForm(true);
                            return;
                        }

                        setCategoryId(e.target.value);
                    }}
                    disabled={loadingCategories}
                    required
                >
                    {!selectedCategoryId && (
                        <option value="" disabled hidden>
                            {loadingCategories
                                ? "Loading categories..."
                                : "Select a category"}
                        </option>
                    )}

                    {orderedCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                            {cat.name}
                        </option>
                    ))}

                    <option
                        value={ADD_CATEGORY_OPTION}
                        className="expense-form-add-category-option"
                    >
                        + Add Category
                    </option>
                </select>

                {categoryError && (
                    <p className="expense-form-error" role="alert">
                        {categoryError}
                    </p>
                )}

                {showDate && (
                    <>
                        <label htmlFor="expense-date">Date:</label>
                        <input
                            id="expense-date"
                            type="date"
                            name="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            required
                        />
                    </>
                )}

                {showDueDate && (
                    <>
                        <label htmlFor="expense-due-date">Due Date:</label>
                        <input
                            id="expense-due-date"
                            type="date"
                            name="dueDate"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            required
                        />
                    </>
                )}

                {showFrequency && (
                    <>
                        <label htmlFor="expense-frequency">Frequency:</label>
                        <select
                            id="expense-frequency"
                            name="frequency"
                            value={frequency}
                            onChange={(e) =>
                                setFrequency(e.target.value as ExpenseFrequency)
                            }
                            required
                        >
                            <option value="" disabled hidden>
                                Select frequency
                            </option>
                            <option value="WEEKLY">Weekly</option>
                            <option value="BIWEEKLY">Biweekly</option>
                            <option value="MONTHLY">Monthly</option>
                        </select>
                    </>
                )}

                {error && (
                    <p className="expense-form-error" role="alert">
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={
                        isSubmitting ||
                        loadingCategories ||
                        !selectedCategoryId
                    }
                >
                    {isEditing
                        ? isSubmitting ? "Saving..." : "Save Changes"
                        : isSubmitting ? "Adding..." : "Add Expense"}
                </button>
            </form>

            {/* Rendered outside the expense form: forms can't be nested. */}
            {showCategoryForm && (
                <div
                    className="form-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowCategoryForm(false);
                        }
                    }}
                >
                    <div onMouseDown={(event) => event.stopPropagation()}>
                        <CategoryForm
                            existingCategories={categories}
                            onClose={() => setShowCategoryForm(false)}
                            onCategoryCreated={handleCategoryCreated}
                        />
                    </div>
                </div>
            )}
        </>
    );
}

export default ExpenseForm;
