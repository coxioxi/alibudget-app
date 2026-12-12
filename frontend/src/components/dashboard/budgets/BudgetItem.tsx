import { useActionMenu } from "../../../hooks/useActionMenu";
import type { Budget, BudgetPeriod } from "../../../types/budget";
import { getMeterColor, type BudgetProgress } from "../../../utils/budgetProgress";
import { getCategoryColor } from "../../../utils/categoryColor";
import { formatDisplayDate } from "../../../utils/expenseDateRange";
import { formatCurrency } from "../../../utils/expenseTotals";
import "../expenses/ExpenseItem.css";
import "./BudgetItem.css";

const PERIOD_LABELS: Record<BudgetPeriod, string> = {
    DAILY: "Daily",
    WEEKLY: "Weekly",
    BIWEEKLY: "Biweekly",
    MONTHLY: "Monthly",
};

interface BudgetItemProps {
    budget: Budget;
    progress: BudgetProgress;
    onEdit: (budget: Budget) => void;
    onToggleActive: (budget: Budget, active: boolean) => void;
}

/** Shows when the period runs, or when it will start. */
function PeriodLine({ budget, progress }: { budget: Budget; progress: BudgetProgress }) {
    if (!budget.period || !budget.startDate) {
        return null;
    }

    return (
        <span className="budget-item-period">
            {PERIOD_LABELS[budget.period]} ·{" "}
            {progress.period
                ? `${formatDisplayDate(progress.period.startDate)} – ${formatDisplayDate(progress.period.endDate)}`
                : `Starts ${formatDisplayDate(budget.startDate)}`}
        </span>
    );
}

/** One budget in the details window. */
function BudgetItem({ budget, progress, onEdit, onToggleActive }: BudgetItemProps) {
    const { isMenuOpen, menuRef, toggleMenu, closeMenu } = useActionMenu();

    const name = budget.category ? budget.name : "General";
    const color = budget.category ? getCategoryColor(budget.category) : "#9ca3af";
    const percent = progress.ratio == null ? null : Math.round(progress.ratio * 100);

    return (
        <article
            className={`budget-item budget-item-${progress.status}${budget.active ? "" : " inactive"}`}
            style={{ "--category-color": color } as React.CSSProperties}
        >
            <label className="budget-item-active" title={budget.active ? "Active" : "Inactive"}>
                <input
                    type="checkbox"
                    checked={budget.active}
                    aria-label={`${name} budget active`}
                    onChange={(event) => onToggleActive(budget, event.target.checked)}
                />
            </label>

            <div className="budget-item-main">
                <div className="budget-item-title">
                    <span className="budget-item-swatch" aria-hidden="true" />
                    <span className="budget-item-name">{name}</span>
                    {!budget.category && (
                        <span className="budget-item-note">All spending</span>
                    )}
                    {!budget.active && <span className="budget-item-note">Inactive</span>}
                </div>

                {progress.limit != null ? (
                    <>
                        {progress.spent != null && percent != null && (
                            <div
                                className="budget-item-meter"
                                role="progressbar"
                                aria-label={`${name}: ${percent}% of the limit used`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={Math.min(percent, 100)}
                            >
                                <span
                                    className="budget-item-meter-fill"
                                    style={{
                                        width: `${Math.min(percent, 100)}%`,
                                        background: getMeterColor(progress.ratio),
                                    }}
                                />
                            </div>
                        )}

                        <div className="budget-item-figures">
                            <span>
                                <strong>{formatCurrency(progress.spent ?? 0)}</strong> of{" "}
                                {formatCurrency(progress.limit)}
                                {percent != null && ` · ${percent}%`}
                            </span>

                            {progress.status === "over" && progress.remaining != null ? (
                                <span className="budget-item-alert">
                                    Over by {formatCurrency(-progress.remaining)}
                                </span>
                            ) : progress.remaining != null ? (
                                <span className="budget-item-left">
                                    {formatCurrency(progress.remaining)} left
                                </span>
                            ) : null}
                        </div>
                    </>
                ) : (
                    <div className="budget-item-figures">
                        <span>
                            No limit
                            {progress.spent != null && (
                                <>
                                    {" · "}
                                    <strong>{formatCurrency(progress.spent)}</strong> spent this period
                                </>
                            )}
                        </span>
                    </div>
                )}

                <PeriodLine budget={budget} progress={progress} />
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
                    aria-label={`Actions for the ${name} budget`}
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
                        aria-label={`Actions for the ${name} budget`}
                    >
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                closeMenu();
                                onEdit(budget);
                            }}
                        >
                            Edit
                        </button>
                    </div>
                )}
            </div>
        </article>
    );
}

export default BudgetItem;
