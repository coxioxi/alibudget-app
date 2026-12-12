import { useActionMenu } from "../../../hooks/useActionMenu";
import type { CreditCard } from "../../../types/creditCard";
import { formatDisplayDate } from "../../../utils/expenseDateRange";
import "../expenses/ExpenseItem.css";
import "./CreditCardItem.css";

interface CreditCardItemProps {
    creditCard: CreditCard;
    // Opens the card's expenses.
    onSelect: (creditCard: CreditCard) => void;
    onEdit: (creditCard: CreditCard) => void;
    onDelete: (creditCard: CreditCard) => void;
}

function CreditCardItem({
    creditCard,
    onSelect,
    onEdit,
    onDelete,
}: CreditCardItemProps) {
    const { isMenuOpen, menuRef, toggleMenu, closeMenu } = useActionMenu();

    return (
        <article className="expense-item credit-card-item">
            {/* The name and due date open the card; the menu is separate so
                using it never opens the card. */}
            <button
                type="button"
                className="credit-card-item-select"
                aria-label={`View expenses for ${creditCard.bankName}`}
                onClick={() => onSelect(creditCard)}
            >
                <span className="expense-item-main">
                    <span className="credit-card-item-name">
                        {creditCard.bankName}
                    </span>

                    <span className="expense-item-due-date">
                        {creditCard.dueDate ? (
                            <>
                                Due{" "}
                                <time dateTime={creditCard.dueDate}>
                                    {formatDisplayDate(creditCard.dueDate)}
                                </time>
                            </>
                        ) : (
                            "No due date"
                        )}
                    </span>
                </span>

                <span className="credit-card-item-chevron" aria-hidden="true">
                    ›
                </span>
            </button>

            <div
                className="expense-item-actions"
                ref={menuRef}
                onClick={(event) => event.stopPropagation()}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <button
                    type="button"
                    className="expense-item-menu-button"
                    aria-label={`Actions for ${creditCard.bankName}`}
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
                        aria-label={`Actions for ${creditCard.bankName}`}
                    >
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                closeMenu();
                                onEdit(creditCard);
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
                                onDelete(creditCard);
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

export default CreditCardItem;
