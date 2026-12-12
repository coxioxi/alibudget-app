import { API_BASE } from "../../../config";
/**
 * BudgetCard.tsx
 *
 * A dashboard card showing how far along their limits the active budgets
 * are in the current period. Clicking it opens BudgetDetailsWindow, where
 * budgets are edited and switched on or off. The card loads the budgets and
 * expenses once and shares them with the window, so it updates with every
 * change made there.
 */

import { useCallback, useEffect, useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import type { Budget } from "../../../types/budget";
import type { Expense } from "../../../types/expense";
import {
    getBudgetProgress,
    getMeterColor,
    type BudgetProgress,
} from "../../../utils/budgetProgress";
import { formatCurrency } from "../../../utils/expenseTotals";
import { getTodayDate } from "../../../utils/recurringExpense";
import "../../shared/summary-card.css";
import BudgetDetailsWindow from "./BudgetDetailsWindow";
import "./BudgetCard.css";

interface BudgetCardProps {
    // Changes whenever expenses may have changed elsewhere, so the card reloads.
    dataVersion: number;
    // Called when the details window closes, since budgets may have changed there.
    onDetailsClosed: () => void;
}

// The card lists this many budgets; the rest are in the window.
const CARD_LIMIT = 4;

const STATUS_ORDER = { over: 0, warning: 1, ok: 2 } as const;

function BudgetCard({ dataVersion, onDetailsClosed }: BudgetCardProps) {
    const { session } = UserAuth();

    const [budgets, setBudgets] = useState<Budget[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        async function fetchData() {
            if (!session) {
                setBudgets([]);
                setExpenses([]);
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const headers = { Authorization: `Bearer ${session.access_token}` };
                const [budgetResponse, expenseResponse] = await Promise.all([
                    fetch(`${API_BASE}/api/budget`, { headers, signal: controller.signal }),
                    fetch(`${API_BASE}/api/expense?today=${getTodayDate()}`, {
                        headers,
                        signal: controller.signal,
                    }),
                ]);

                if (!budgetResponse.ok || !expenseResponse.ok) {
                    throw new Error("Failed to load budgets.");
                }

                setBudgets(await budgetResponse.json());
                setExpenses(await expenseResponse.json());
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") {
                    return;
                }

                setError("Could not load budgets.");
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void fetchData();

        return () => controller.abort();
    }, [session, dataVersion]);

    const handleBudgetSaved = useCallback((savedBudget: Budget) => {
        setBudgets((previousBudgets) =>
            previousBudgets.map((budget) => (budget.id === savedBudget.id ? savedBudget : budget))
        );
    }, []);

    const closeDetails = useCallback(() => {
        setIsDetailsOpen(false);
        onDetailsClosed();
    }, [onDetailsClosed]);

    // Active budgets with a limit: over budget first, then the fullest.
    const tracked: { budget: Budget; progress: BudgetProgress }[] = budgets
        .filter((budget) => budget.active && budget.amountLimit != null)
        .map((budget) => ({ budget, progress: getBudgetProgress(budget, expenses) }))
        .sort(
            (a, b) =>
                STATUS_ORDER[a.progress.status] - STATUS_ORDER[b.progress.status] ||
                (b.progress.ratio ?? 0) - (a.progress.ratio ?? 0)
        );

    const overCount = tracked.filter(({ progress }) => progress.status === "over").length;

    return (
        <>
            <div
                className="summary-card budget-card"
                role="button"
                tabIndex={0}
                onClick={() => setIsDetailsOpen(true)}
                onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) {
                        return;
                    }

                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setIsDetailsOpen(true);
                    }
                }}
            >
                <div className="summary-card-header">
                    <h2>Budgets</h2>

                    {overCount > 0 && (
                        <span className="budget-card-over-badge">{overCount} over budget</span>
                    )}
                </div>

                {loading ? (
                    <p className="budget-card-message">Loading...</p>
                ) : error ? (
                    <p className="budget-card-message">{error}</p>
                ) : tracked.length === 0 ? (
                    <p className="budget-card-message">
                        No active budgets with a limit yet. Open to set one up.
                    </p>
                ) : (
                    <ul className="budget-card-list">
                        {tracked.slice(0, CARD_LIMIT).map(({ budget, progress }) => {
                            const percent = Math.round((progress.ratio ?? 0) * 100);

                            return (
                                <li
                                    key={budget.id}
                                    className={`budget-card-row budget-card-${progress.status}`}
                                >
                                    <div className="budget-card-row-top">
                                        <span className="budget-card-name">
                                            {budget.category ? budget.name : "General"}
                                        </span>
                                        <span className="budget-card-amounts">
                                            {formatCurrency(progress.spent ?? 0)} of{" "}
                                            {formatCurrency(progress.limit ?? 0)}
                                        </span>
                                    </div>

                                    <div className="budget-card-meter" aria-hidden="true">
                                        <span
                                            style={{
                                                width: `${Math.min(percent, 100)}%`,
                                                background: getMeterColor(progress.ratio),
                                            }}
                                        />
                                    </div>

                                    {progress.status === "over" && progress.remaining != null && (
                                        <span className="budget-card-alert">
                                            Over by {formatCurrency(-progress.remaining)}
                                        </span>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                )}

                <p className="summary-card-footer">
                    {tracked.length} active
                    {tracked.length > CARD_LIMIT && ` · ${tracked.length - CARD_LIMIT} more`}
                    {" · "}View budgets →
                </p>
            </div>

            {isDetailsOpen && (
                <BudgetDetailsWindow
                    budgets={budgets}
                    expenses={expenses}
                    loading={loading}
                    error={error}
                    onBudgetSaved={handleBudgetSaved}
                    onClose={closeDetails}
                />
            )}
        </>
    );
}

export default BudgetCard;
