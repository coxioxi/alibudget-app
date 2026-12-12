import { API_BASE } from "../../../config";
/**
 * IncomeCard.tsx
 *
 * A dashboard card showing the income received in a selected date range,
 * like ExpenseCard. Clicking it opens IncomeDetailsWindow with every income.
 *
 * Incomes are recurring streams (amount, first payment date, frequency), so
 * the total counts each payment received from the range's start up to today.
 * The card loads the incomes once and shares them with the window, so the
 * total updates as soon as an income is added, edited or deleted.
 */

import { useCallback, useEffect, useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import { useDateRangeBounds } from "../../../hooks/useDateRangeBounds";
import type { ExpenseDateRange } from "../../../types/expense";
import type { Income } from "../../../types/income";
import { getRangeLabel } from "../../../utils/expenseDateRange";
import { formatCurrency } from "../../../utils/expenseTotals";
import { getIncomeTotalForRange } from "../../../utils/incomeTotals";
import { CardCustomDates, CardDateRangeSelect } from "../../shared/CardDateRangeSelect";
import IncomeDetailsWindow from "./IncomeDetailsWindow";
import "../../shared/summary-card.css";
import "./IncomeCard.css";

interface IncomeCardProps {
    // Called when the details window closes, since incomes may have changed there.
    onDetailsClosed: () => void;
}

function IncomeCard({ onDetailsClosed }: IncomeCardProps) {
    const { session } = UserAuth();

    const [incomes, setIncomes] = useState<Income[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [dateRange, setDateRange] = useState<ExpenseDateRange>("Month");
    const [customStartDate, setCustomStartDate] = useState("");
    const [customEndDate, setCustomEndDate] = useState("");

    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        async function fetchIncomes() {
            if (!session) {
                setIncomes([]);
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const response = await fetch(`${API_BASE}/api/income`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error("Failed to fetch incomes.");
                }

                const data: Income[] = await response.json();
                setIncomes(data);
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") {
                    return;
                }

                setError("Could not load income.");
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void fetchIncomes();

        return () => controller.abort();
    }, [session]);

    const { dateBounds, dateRangeError } = useDateRangeBounds(
        dateRange,
        customStartDate,
        customEndDate
    );

    const total = dateRangeError ? 0 : getIncomeTotalForRange(incomes, dateBounds);

    // Create adds the income; edit replaces it with the saved version.
    const handleIncomeSaved = useCallback((savedIncome: Income) => {
        setIncomes((previousIncomes) =>
            previousIncomes.some((income) => income.id === savedIncome.id)
                ? previousIncomes.map((income) =>
                      income.id === savedIncome.id ? savedIncome : income
                  )
                : [...previousIncomes, savedIncome]
        );
    }, []);

    const handleIncomeDeleted = useCallback((incomeId: string) => {
        setIncomes((previousIncomes) =>
            previousIncomes.filter((income) => income.id !== incomeId)
        );
    }, []);

    const closeDetails = useCallback(() => {
        setIsDetailsOpen(false);
        onDetailsClosed();
    }, [onDetailsClosed]);

    return (
        <>
            {/* The card acts as a button: focusable and activatable with
                Enter or Space. */}
            <div
                className="summary-card income-card"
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
                    <h2>Income</h2>

                    <CardDateRangeSelect
                        id="income-date-range"
                        dateRange={dateRange}
                        onDateRangeChange={setDateRange}
                    />
                </div>

                <CardCustomDates
                    dateRange={dateRange}
                    customStartDate={customStartDate}
                    customEndDate={customEndDate}
                    onCustomStartDateChange={setCustomStartDate}
                    onCustomEndDateChange={setCustomEndDate}
                />

                <div className="summary-card-total">
                    {loading ? (
                        <p></p>
                    ) : error ? (
                        <p>{error}</p>
                    ) : dateRangeError ? (
                        <p>{formatCurrency(0)}</p>
                    ) : (
                        <p>{formatCurrency(total)}</p>
                    )}
                </div>

                <p className="summary-card-footer">
                    {getRangeLabel(dateRange)}
                    {" · "}View incomes →
                </p>
            </div>

            {isDetailsOpen && (
                <IncomeDetailsWindow
                    incomes={incomes}
                    loading={loading}
                    error={error}
                    onIncomeSaved={handleIncomeSaved}
                    onIncomeDeleted={handleIncomeDeleted}
                    dateRange={dateRange}
                    onDateRangeChange={setDateRange}
                    customStartDate={customStartDate}
                    customEndDate={customEndDate}
                    onCustomStartDateChange={setCustomStartDate}
                    onCustomEndDateChange={setCustomEndDate}
                    onClose={closeDetails}
                />
            )}
        </>
    );
}

export default IncomeCard;
