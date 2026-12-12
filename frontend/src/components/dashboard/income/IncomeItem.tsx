import { useActionMenu } from "../../../hooks/useActionMenu";
import type { DateBounds } from "../../../hooks/useDateRangeBounds";
import type { Income, IncomeFrequency } from "../../../types/income";
import { formatDisplayDate } from "../../../utils/expenseDateRange";
import { formatCurrency } from "../../../utils/expenseTotals";
import {
    getIncomePaymentsReceived,
    getIncomeReceivedAmount,
    getNextIncomePaymentDate,
} from "../../../utils/incomeTotals";
import "../expenses/ExpenseItem.css";
import "./IncomeItem.css";

const FREQUENCY_LABELS: Record<IncomeFrequency, string> = {
    ONCE: "One-time",
    WEEKLY: "Weekly",
    BIWEEKLY: "Biweekly",
    MONTHLY: "Monthly",
};

interface IncomeItemProps {
    income: Income;
    // The selected date range; null for "All". Not used while the range has an error.
    dateBounds: DateBounds | null;
    dateRangeError: string;
    onEdit: (income: Income) => void;
    onDelete: (income: Income) => void;
}

/** One income in the details window, with what it paid in the selected range. */
function IncomeItem({ income, dateBounds, dateRangeError, onEdit, onDelete }: IncomeItemProps) {
    const { isMenuOpen, menuRef, toggleMenu, closeMenu } = useActionMenu();

    const nextPayment = getNextIncomePaymentDate(income);
    const paymentCount = dateRangeError
        ? 0
        : getIncomePaymentsReceived(income, dateBounds).length;
    const receivedAmount = dateRangeError ? 0 : getIncomeReceivedAmount(income, dateBounds);

    return (
        <article className="expense-item income-item">
            <div className="expense-item-main">
                <span className="expense-item-amount">{formatCurrency(Number(income.amount))}</span>

                <span className="expense-item-description">{income.source}</span>

                <span className="income-item-frequency">
                    {FREQUENCY_LABELS[income.frequency] ?? income.frequency}
                </span>

                <span className="expense-item-due-date">
                    {nextPayment ? (
                        <>
                            Next payment{" "}
                            <time dateTime={nextPayment}>{formatDisplayDate(nextPayment)}</time>
                        </>
                    ) : income.date ? (
                        <>
                            Paid <time dateTime={income.date}>{formatDisplayDate(income.date)}</time>
                        </>
                    ) : null}
                </span>

                {!dateRangeError && (
                    <span className="income-item-received">
                        {paymentCount} {paymentCount === 1 ? "payment" : "payments"} ·{" "}
                        {formatCurrency(receivedAmount)} in this range
                    </span>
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
                    aria-label={`Actions for ${income.source}`}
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
                        aria-label={`Actions for ${income.source}`}
                    >
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                closeMenu();
                                onEdit(income);
                            }}
                        >
                            Edit
                        </button>

                        <button
                            type="button"
                            role="menuitem"
                            className="expense-item-delete-action"
                            onClick={() => {
                                closeMenu();
                                onDelete(income);
                            }}
                        >
                            Delete
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
}

export default IncomeItem;
