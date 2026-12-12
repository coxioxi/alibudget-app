import { API_BASE } from "../../../config";
import { useCallback } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { UserAuth } from "../../../context/AuthContext";
import type { Category } from "../../../types/category";
import type { Expense, ExpenseTab } from "../../../types/expense";
import { getCategoryColor } from "../../../utils/categoryColor";
import { useActionMenu } from "../../../hooks/useActionMenu";
import { isUndefinedCategory } from "../../../utils/category";
import { formatCurrency, sumExpenseAmounts } from "../../../utils/expenseTotals";
import ExpenseItem from "../expenses/ExpenseItem";
import "./ExpenseCategorySection.css";

interface ExpenseCategorySectionProps {
    category: Category;
    expenses: Expense[];
    activeTab: ExpenseTab;
    onExpenseDeleted: () => Promise<void>;
    onPaidChange?: (expense: Expense, markAsPaid: boolean) => void;
    onMoveToNextCycle?: (expense: Expense) => Promise<void>;
    onEdit?: (expense: Expense) => void;
    onEditCategory?: (category: Category) => void;
    onDeleteCategory?: (category: Category) => void;
    // Open/closed state is owned by the window so each tab keeps its own.
    isExpanded: boolean;
    onToggleExpanded: (categoryId: string) => void;
}

function ExpenseCategorySection({
    category,
    expenses,
    activeTab,
    onPaidChange,
    onMoveToNextCycle,
    onExpenseDeleted,
    onEdit,
    onEditCategory,
    onDeleteCategory,
    isExpanded,
    onToggleExpanded,
}: ExpenseCategorySectionProps) {
    const { session } = UserAuth();
    const { isMenuOpen, menuRef, toggleMenu, closeMenu } = useActionMenu();

    // `expenses` is already filtered by the window (tab, credit card and date
    // range), so the total always matches what the section lists.
    const categoryTotal = sumExpenseAmounts(expenses);

    // Only the drag handle starts a drag, so clicking the header, its menu
    // or the expenses inside keeps working as before.
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: category.id });

    
    const handleDelete = useCallback(
        async (selectedExpense: Expense) => {
            if (!session) {
                console.error("No session available.");
                return;
            }

            const confirmed = window.confirm(
                `Are you sure you want to delete "${selectedExpense.description}"?`
            );

            if (!confirmed) {
                return;
            }

            try {
                const response = await fetch(
                    `${API_BASE}/api/expense/${selectedExpense.id}`,
                    {
                        method: "DELETE",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to delete expense.");
                }

                await onExpenseDeleted();
            } catch (err) {
                console.error(err);
            }
        },
        [session, onExpenseDeleted]
    );


    return (
        <section
            ref={setNodeRef}
            className={`expense-category-section${isDragging ? " dragging" : ""}`}
            style={
                {
                    "--category-color": getCategoryColor(category),
                    transform: CSS.Translate.toString(transform),
                    transition,
                } as React.CSSProperties
            }
        >
            <div className="expense-category-header-row">
                <button
                    type="button"
                    ref={setActivatorNodeRef}
                    className="expense-category-drag-handle"
                    aria-label={`Reorder ${category.name} category`}
                    {...attributes}
                    {...listeners}
                >
                    ⠿
                </button>

                <button
                    type="button"
                    className="expense-category-header"
                    aria-expanded={isExpanded}
                    onClick={() => onToggleExpanded(category.id)}
                >
                    <span className="expense-category-name">
                        <span
                            className="expense-category-color"
                            aria-hidden="true"
                        />

                        {category.name}
                    </span>

                    <span className="expense-category-summary">
                        <span
                            className="expense-category-total"
                            aria-label={`${formatCurrency(categoryTotal)} spent in ${category.name}`}
                        >
                            {"Total: " + formatCurrency(categoryTotal)}
                        </span>

                        <span
                            className={`expense-category-chevron ${
                                isExpanded ? "expanded" : ""
                            }`}
                            aria-hidden="true"
                        >
                            ▾
                        </span>
                    </span>
                </button>

                {isUndefinedCategory(category) ? (
                    // No menu for Undefined; keep its space so the totals line
                    // up with the other categories.
                    <span className="expense-category-actions-spacer" aria-hidden="true" />
                ) : (
                    <div
                        className="expense-item-actions expense-category-actions"
                        ref={menuRef}
                    >
                        <button
                            type="button"
                            className="expense-item-menu-button"
                            aria-label={`Actions for ${category.name} category`}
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
                                aria-label={`Actions for ${category.name} category`}
                            >
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        closeMenu();
                                        onEditCategory?.(category);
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
                                        onDeleteCategory?.(category);
                                    }}
                                >
                                    Delete
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {isExpanded && (
                <div className="expense-category-items">
                    {expenses.length === 0 ? (
                        <p className="expense-category-empty">
                            No expenses in this category.
                        </p>
                    ) : (
                        expenses.map((expense) => (
                            <ExpenseItem
                                key={expense.id}
                                expense={expense}
                                activeTab={activeTab}
                                onPaidChange={onPaidChange}
                                onMoveToNextCycle={onMoveToNextCycle}
                                onEdit={onEdit}
                                onDelete={(selectedExpense) => {
                                    handleDelete(selectedExpense);
                                }}

                            />
                        ))
                    )}
                </div>
            )}
        </section>
    );
}

export default ExpenseCategorySection;