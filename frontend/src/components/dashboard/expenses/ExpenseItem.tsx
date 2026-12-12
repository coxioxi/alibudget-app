
import { useState } from "react";
import { useActionMenu } from "../../../hooks/useActionMenu";
import "./ExpenseItem.css";
import type { Expense, ExpenseTab } from "../../../types/expense";
import { isOverdue } from "../../../utils/recurringExpense";
import { getExpenseType } from "../../../utils/expenseType";
import { formatDisplayDate } from "../../../utils/expenseDateRange";

interface ExpenseItemProps {
    expense: Expense;
    onEdit?: (expense: Expense) => void;
    onDelete?: (expense: Expense) => void;
    onPaidChange?: (expense: Expense, markAsPaid: boolean) => void;
    onMoveToNextCycle?: (expense: Expense) => Promise<void>;
    activeTab: ExpenseTab;
}

function renderLabeledDate(date?: string | null) {
    if (!date) {
        return "Not set";
    }

    return <time dateTime={date}>{formatDisplayDate(date)}</time>;
}

function ExpenseItem({
    expense,
    onEdit,
    onDelete,
    onPaidChange,
    onMoveToNextCycle,
    activeTab,
}: ExpenseItemProps) {
    const { isMenuOpen, menuRef, toggleMenu, closeMenu } = useActionMenu();
    const [isMovingToNextCycle, setIsMovingToNextCycle] = useState(false);

    const showDueDate = getExpenseType(expense) !== "NON_FIXED";
    // Paid status comes straight from paidDate; null (or missing) is unpaid.
    const hasBeenPaid = expense.paidDate != null;
    const overdue = isOverdue(expense);
    // An overdue bill that repeats can be skipped to its next due date
    // instead of being paid; one without a frequency has no next cycle.
    const showNextCycleButton =
        activeTab === "Fixed" && overdue && expense.frequency != null;
    const showPaidCheckbox = activeTab === "Fixed" && !showNextCycleButton;

    async function handleMoveToNextCycle() {
        setIsMovingToNextCycle(true);

        try {
            await onMoveToNextCycle?.(expense);
        } finally {
            setIsMovingToNextCycle(false);
        }
    }

    function handleEdit() {
        closeMenu();
        onEdit?.(expense);
    }

    function handleDelete() {
        closeMenu();
        onDelete?.(expense);
    }

    function handlePaidChange() {
        onPaidChange?.(expense, !hasBeenPaid);
    }

    return (
        <article className={`expense-item${overdue ? " overdue" : ""}`}>

            {showPaidCheckbox && (
                    <input
                        type="checkbox"
                        className="expense-item-paid-checkbox"
                        aria-label={`Mark ${expense.description} as paid`}
                        checked={hasBeenPaid}
                        onChange={() => handlePaidChange()}
                    />
                )}

            {showNextCycleButton && (
                <button
                    type="button"
                    className="expense-item-next-cycle-button"
                    aria-label={`Move ${expense.description} to its next cycle`}
                    disabled={isMovingToNextCycle}
                    onClick={handleMoveToNextCycle}
                >
                    {isMovingToNextCycle ? "Moving..." : "Move to next cycle"}
                </button>
            )}

            <div className="expense-item-main">
                <span className="expense-item-amount">
                    {Number(expense.amount).toLocaleString("en-US", {
                        style: "currency",
                        currency: "USD",
                    })}
                </span>

                <span className="expense-item-description">
                    {expense.description}
                </span>

                {overdue && (
                    <span className="expense-item-overdue-badge">Overdue</span>
                )}

                {activeTab === "Fixed" ? (
                    <dl className="expense-item-dates">
                        <div className="expense-item-date-field">
                            <dt>Due date</dt>
                            <dd>{renderLabeledDate(expense.dueDate)}</dd>
                        </div>

                        {expense.paidDate && (
                            <div className="expense-item-date-field">
                                <dt>Paid on</dt>
                                <dd>{renderLabeledDate(expense.paidDate)}</dd>
                            </div>
                        )}
                    </dl>
                ) : (
                    <>
                        {expense.date && (
                            <time
                                className="expense-item-date"
                                dateTime={expense.date}
                            >
                                {formatDisplayDate(expense.date)}
                            </time>
                        )}

                        {showDueDate && expense.dueDate && (
                            <span className="expense-item-due-date">
                                Due {formatDisplayDate(expense.dueDate)}
                            </span>
                        )}
                    </>
                )}
            </div>

            <div
                className="expense-item-actions"
                ref={menuRef}
                onClick={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <button
                    type="button"
                    className="expense-item-menu-button"
                    aria-label={`Actions for ${expense.description}`}
                    aria-haspopup="menu"
                    aria-expanded={isMenuOpen}
                    onClick={toggleMenu}
                >
                    ⋮
                </button>

                {isMenuOpen && (
                    <div
                        className="expense-item-menu"
                        role="menu"
                        aria-label={`Actions for ${expense.description}`}
                    >
                        <button
                            type="button"
                            role="menuitem"
                            onClick={handleEdit}
                        >
                            Edit
                        </button>

                        <button
                            type="button"
                            role="menuitem"
                            className="expense-item-delete-action"
                            onClick={handleDelete}
                        >
                            Delete
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
}

export default ExpenseItem;
