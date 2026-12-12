import { useCallback, useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import type { Budget } from "../../../types/budget";
import type { Expense } from "../../../types/expense";
import { getBudgetProgress } from "../../../utils/budgetProgress";
import DetailsWindow from "../../shared/DetailsWindow";
import "../../shared/details-window.css";
import "../../shared/modal.css";
import BudgetForm from "./BudgetForm";
import BudgetItem from "./BudgetItem";
import { saveBudget, toUpdateRequest } from "./budgetApi";
import "./BudgetDetailsWindow.css";

type BudgetFilter = "ALL" | "LIMIT" | "NO_LIMIT";

const FILTERS: { value: BudgetFilter; label: string }[] = [
    { value: "ALL", label: "All" },
    { value: "LIMIT", label: "With limit" },
    { value: "NO_LIMIT", label: "No limit" },
];

interface BudgetDetailsWindowProps {
    // From BudgetCard, so the card updates with every change made here.
    budgets: Budget[];
    expenses: Expense[];
    loading: boolean;
    error: string;
    onBudgetSaved: (budget: Budget) => void;
    onClose: () => void;
}

/** General budget first, then by name. */
function sortBudgets(budgets: Budget[]): Budget[] {
    return [...budgets].sort((a, b) => {
        if (!a.category !== !b.category) {
            return a.category ? 1 : -1;
        }

        return a.name.localeCompare(b.name);
    });
}

/** The window the budget card opens: every budget, its progress and editing. */
function BudgetDetailsWindow({
    budgets,
    expenses,
    loading,
    error,
    onBudgetSaved,
    onClose,
}: BudgetDetailsWindowProps) {
    const { session } = UserAuth();

    const [filter, setFilter] = useState<BudgetFilter>("ALL");
    const [openSections, setOpenSections] = useState({ limit: true, noLimit: true });
    const [budgetToEdit, setBudgetToEdit] = useState<Budget | null>(null);

    const sorted = sortBudgets(budgets);
    const withLimit = sorted.filter((budget) => budget.amountLimit != null);
    const withoutLimit = sorted.filter((budget) => budget.amountLimit == null);

    const handleToggleActive = useCallback(
        async (budget: Budget, active: boolean) => {
            if (!session) {
                return;
            }

            try {
                const saved = await saveBudget(
                    session.access_token,
                    budget.id,
                    toUpdateRequest(budget, { active })
                );
                onBudgetSaved(saved);
            } catch (err) {
                // The checkbox reads `active` from the budget, so it stays as saved.
                console.error(err);
                window.alert(
                    err instanceof Error ? err.message : "Could not update the budget. Please try again."
                );
            }
        },
        [session, onBudgetSaved]
    );

    function renderSection(
        key: "limit" | "noLimit",
        title: string,
        sectionBudgets: Budget[],
        emptyMessage: string
    ) {
        const isOpen = openSections[key];

        return (
            <section>
                <button
                    type="button"
                    className="budget-section-header"
                    aria-expanded={isOpen}
                    onClick={() =>
                        setOpenSections((previous) => ({ ...previous, [key]: !previous[key] }))
                    }
                >
                    <span>
                        {title} <span className="budget-section-count">({sectionBudgets.length})</span>
                    </span>
                    <span
                        className={`budget-section-chevron${isOpen ? " expanded" : ""}`}
                        aria-hidden="true"
                    >
                        ▾
                    </span>
                </button>

                {isOpen &&
                    (sectionBudgets.length === 0 ? (
                        <p className="details-message">{emptyMessage}</p>
                    ) : (
                        <div className="details-list">
                            {sectionBudgets.map((budget) => (
                                <BudgetItem
                                    key={budget.id}
                                    budget={budget}
                                    progress={getBudgetProgress(budget, expenses)}
                                    onEdit={setBudgetToEdit}
                                    onToggleActive={handleToggleActive}
                                />
                            ))}
                        </div>
                    ))}
            </section>
        );
    }

    return (
        <DetailsWindow ariaLabel="Budgets" onClose={onClose}>
            <section className="details-content">
                <header className="details-content-header">
                    <div className="details-content-title">
                        <h3>Budgets</h3>
                    </div>

                    <div className="budget-filter" role="group" aria-label="Show budgets">
                        {FILTERS.map(({ value, label }) => (
                            <button
                                key={value}
                                type="button"
                                className={`budget-filter-option${filter === value ? " selected" : ""}`}
                                aria-pressed={filter === value}
                                onClick={() => setFilter(value)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>

                    {budgetToEdit && (
                        <div
                            className="form-backdrop"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setBudgetToEdit(null);
                                }
                            }}
                        >
                            <div onMouseDown={(event) => event.stopPropagation()}>
                                <BudgetForm
                                    key={budgetToEdit.id}
                                    budget={budgetToEdit}
                                    onClose={() => setBudgetToEdit(null)}
                                    onBudgetSaved={onBudgetSaved}
                                />
                            </div>
                        </div>
                    )}
                </header>

                <p className="budget-hint">
                    Each category has a budget, plus a general one for all spending. Give one a
                    limit and a period, and tick it to make it active.
                </p>

                {loading ? (
                    <p className="details-message">Loading budgets...</p>
                ) : error ? (
                    <p className="details-error">{error}</p>
                ) : budgets.length === 0 ? (
                    <p className="details-message">No budgets yet. Each new category gets one.</p>
                ) : (
                    <div className="budget-sections">
                        {filter !== "NO_LIMIT" &&
                            renderSection(
                                "limit",
                                "With limit",
                                withLimit,
                                "No budget has a limit yet. Edit one to set it."
                            )}

                        {filter !== "LIMIT" &&
                            renderSection(
                                "noLimit",
                                "No limit",
                                withoutLimit,
                                "Every budget has a limit."
                            )}
                    </div>
                )}
            </section>
        </DetailsWindow>
    );
}

export default BudgetDetailsWindow;
