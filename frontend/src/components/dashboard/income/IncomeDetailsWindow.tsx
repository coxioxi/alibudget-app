import { API_BASE } from "../../../config";
import { useCallback, useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import { useDateRangeBounds } from "../../../hooks/useDateRangeBounds";
import type { ExpenseDateRange } from "../../../types/expense";
import type { Income } from "../../../types/income";
import { getIncomeTotalForRange } from "../../../utils/incomeTotals";
import DateRangeSummary from "../../shared/DateRangeSummary";
import DetailsWindow from "../../shared/DetailsWindow";
import "../../shared/details-window.css";
import "../../shared/modal.css";
import IncomeForm from "./IncomeForm";
import IncomeItem from "./IncomeItem";

interface IncomeDetailsWindowProps {
    // The incomes come from IncomeCard, so its total updates with every change.
    incomes: Income[];
    loading: boolean;
    error: string;
    onIncomeSaved: (income: Income) => void;
    onIncomeDeleted: (incomeId: string) => void;
    dateRange: ExpenseDateRange;
    onDateRangeChange: (range: ExpenseDateRange) => void;
    customStartDate: string;
    customEndDate: string;
    onCustomStartDateChange: (date: string) => void;
    onCustomEndDateChange: (date: string) => void;
    onClose: () => void;
}

/** The window the income card opens: the total for the range and every income. */
function IncomeDetailsWindow({
    incomes,
    loading,
    error,
    onIncomeSaved,
    onIncomeDeleted,
    dateRange,
    onDateRangeChange,
    customStartDate,
    customEndDate,
    onCustomStartDateChange,
    onCustomEndDateChange,
    onClose,
}: IncomeDetailsWindowProps) {
    const { session } = UserAuth();

    const [showIncomeForm, setShowIncomeForm] = useState(false);
    const [incomeToEdit, setIncomeToEdit] = useState<Income | null>(null);

    const { dateBounds, dateRangeError } = useDateRangeBounds(
        dateRange,
        customStartDate,
        customEndDate
    );

    const total = dateRangeError ? 0 : getIncomeTotalForRange(incomes, dateBounds);

    // Newest first, so a just-added income is easy to find.
    const sortedIncomes = [...incomes].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));

    const handleDelete = useCallback(
        async (income: Income) => {
            if (!session) {
                return;
            }

            const confirmed = window.confirm(
                `Are you sure you want to delete "${income.source}"?`
            );

            if (!confirmed) {
                return;
            }

            try {
                const response = await fetch(
                    `${API_BASE}/api/income/${income.id}`,
                    {
                        method: "DELETE",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to delete income.");
                }

                onIncomeDeleted(income.id);
            } catch (err) {
                console.error(err);
                window.alert(`Could not delete "${income.source}". Please try again.`);
            }
        },
        [session, onIncomeDeleted]
    );

    return (
        <DetailsWindow ariaLabel="Income" onClose={onClose}>
            <section className="details-content">
                <DateRangeSummary
                    title="Total income"
                    amount={total}
                    hideAmount={loading || Boolean(error)}
                    dateRangeError={dateRangeError}
                    dateRange={dateRange}
                    onDateRangeChange={onDateRangeChange}
                    customStartDate={customStartDate}
                    customEndDate={customEndDate}
                    onCustomStartDateChange={onCustomStartDateChange}
                    onCustomEndDateChange={onCustomEndDateChange}
                />

                <header className="details-content-header">
                    <div className="details-content-title">
                        <h3>Incomes</h3>
                    </div>

                    <div className="details-actions">
                        <button
                            type="button"
                            className="action-button"
                            onClick={() => setShowIncomeForm(true)}
                        >
                            Add Income
                        </button>
                    </div>

                    {showIncomeForm && (
                        <div
                            className="form-backdrop"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setShowIncomeForm(false);
                                }
                            }}
                        >
                            <div onMouseDown={(event) => event.stopPropagation()}>
                                <IncomeForm
                                    existingIncomes={incomes}
                                    onClose={() => setShowIncomeForm(false)}
                                    onIncomeSaved={onIncomeSaved}
                                />
                            </div>
                        </div>
                    )}

                    {incomeToEdit && (
                        <div
                            className="form-backdrop"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setIncomeToEdit(null);
                                }
                            }}
                        >
                            <div onMouseDown={(event) => event.stopPropagation()}>
                                <IncomeForm
                                    key={incomeToEdit.id}
                                    income={incomeToEdit}
                                    existingIncomes={incomes}
                                    onClose={() => setIncomeToEdit(null)}
                                    onIncomeSaved={onIncomeSaved}
                                />
                            </div>
                        </div>
                    )}
                </header>

                {loading ? (
                    <p className="details-message">Loading income...</p>
                ) : error ? (
                    <p className="details-error">{error}</p>
                ) : incomes.length === 0 ? (
                    <p className="details-message">Add an income to get started.</p>
                ) : (
                    <div className="details-list">
                        {sortedIncomes.map((income) => (
                            <IncomeItem
                                key={income.id}
                                income={income}
                                dateBounds={dateBounds}
                                dateRangeError={dateRangeError}
                                onEdit={setIncomeToEdit}
                                onDelete={handleDelete}
                            />
                        ))}
                    </div>
                )}
            </section>
        </DetailsWindow>
    );
}

export default IncomeDetailsWindow;
