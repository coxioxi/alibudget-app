import { API_BASE } from "../../../config";
/**
 * ExpenseCard.tsx
 *
 * A dashboard card that shows the user's total expenses for a selected
 * date range (This Week, This Month, or a Custom range).
 *
 * How it works:
 *  1. The user picks a range from the dropdown.
 *  2. The component converts that choice into a start/end date (YYYY-MM-DD).
 *  3. It calls the Spring Boot endpoint `GET /api/expense/total/range`
 *     with the user's Supabase access token as a Bearer token.
 *  4. The returned total is displayed formatted as USD currency.
 *
 * The whole card is clickable (intended to open a detailed report), while
 * the controls inside it (dropdown, date inputs) stop click propagation so
 * interacting with them does not trigger navigation.
 */

import type { ExpenseDateRange } from "../../../types/expense";
import { UserAuth } from "../../../context/AuthContext";
import { useEffect, useState } from "react";
import ExpenseDetailsWindow from "./ExpenseDetailsWindow";
import { getDateBounds, getRangeLabel } from "../../../utils/expenseDateRange";
import { formatCurrency } from "../../../utils/expenseTotals";
import { CardCustomDates, CardDateRangeSelect } from "../../shared/CardDateRangeSelect";
import "../../shared/summary-card.css";
import "./ExpenseCard.css";

/**
 * ExpenseCard component.
 *
 * Displays the total expense amount for the selected period, with a
 * dropdown to switch between Week, Month, and Custom ranges.
 *
 * Requires an authenticated user (via `UserAuth()` context). When there is
 * no session, the amount is reset to 0 and no request is made.
 */
interface ExpenseCardProps {
    // Changes whenever expenses may have changed elsewhere, so the total reloads.
    dataVersion: number;
    // Called when the details window closes, since expenses may have changed there.
    onDetailsClosed: () => void;
}

function ExpenseCard({ dataVersion, onDetailsClosed }: ExpenseCardProps) {
    // Auth session from context; provides the access token for API calls.
    const { session } = UserAuth();

    // ---- State ----------------------------------------------------------

    /** Total expenses returned by the backend for the selected range. */
    const [amount, setAmount] = useState<number>(0);

    /** Currently selected range option. Defaults to the current week. */
    const [dateRange, setDateRange] =
        useState<ExpenseDateRange>("Month");

    /** Custom range inputs (YYYY-MM-DD). Only used when dateRange === "Custom". */
    const [customStartDate, setCustomStartDate] = useState("");
    const [customEndDate, setCustomEndDate] = useState("");

    /** True while a request is in flight. */
    const [loading, setLoading] = useState(false);

    /** User-facing error message; empty string means no error. */
    const [error, setError] = useState("");

    const [isDetailsOpen, setIsDetailsOpen] = useState(false);

    // ---- Data fetching --------------------------------------------------

    /**
     * Fetches the expense total whenever the session or any date selection
     * changes. Performs validation first, then calls the backend.
     */
    useEffect(() => {
        // Not logged in: nothing to fetch, show $0.00.
        if (!session) {
            setAmount(0);
            return;
        }

        // AbortController lets us cancel the request if the inputs change
        // again before it finishes (prevents stale responses overwriting
        // newer ones) or if the component unmounts.
        const controller = new AbortController();

        // Calls the backend end point responsible for calculating the total expenses regardless of the date range.
        const fetchTotalExpenseAmount = async () => {
            setLoading(true);
            setError("");

            try {
                if (!session) {
                    setAmount(0);
                    return;
                }
                const response = await fetch(
                    `${API_BASE}/api/expense/total`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                        signal: controller.signal,
                    }
                );
                if (!response.ok) {
                    throw new Error("Failed to fetch expense amount.");
                }
                const total: number = await response.json();
                setAmount(total);
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") {
                    return;
                }
                setError("Could not load expenses.");
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        if (dateRange === "All") {
            fetchTotalExpenseAmount();
            return;
        }

        // Pick the dates: user-entered for "Custom", computed for presets.
        const { startDate, endDate } =
            dateRange === "Custom"
                ? {
                      startDate: customStartDate,
                      endDate: customEndDate,
                  }
                : getDateBounds(dateRange);

        // Custom range not fully filled in yet: wait for both dates.
        if (!startDate || !endDate) {
            setAmount(0);
            setError("");
            return;
        }

        // Validation: YYYY-MM-DD strings compare correctly as plain strings.
        if (startDate > endDate) {
            setAmount(0);
            setError("Start date must be before end date.");
            return;
        }

        /** Calls the backend and updates amount/loading/error state. */
        async function fetchExpenseAmount() {
            setLoading(true);
            setError("");

            try {
                // Extra guard so TypeScript knows `session` is non-null
                // inside this async closure.
                if (!session) {
                    setAmount(0);
                    return;
                }

                // Send the selected date range to Spring Boot as query params.
                const params = new URLSearchParams({
                    startDate,
                    endDate,
                });

                const response = await fetch(
                    `${API_BASE}/api/expense/total/range?${params.toString()}`,
                    {
                        method: "GET",
                        headers: {
                            // Supabase JWT, verified by the backend.
                            Authorization: `Bearer ${session.access_token}`,
                        },
                        signal: controller.signal,
                    }
                );

                // fetch() only rejects on network errors, so check HTTP status.
                if (!response.ok) {
                    throw new Error("Failed to fetch expense amount.");
                }

                // The endpoint returns a plain number (the total).
                const total: number = await response.json();
                setAmount(total);
            } catch (err) {
                // An aborted request is expected (a newer request replaced it),
                // so don't show an error for it.
                if (err instanceof Error && err.name === "AbortError") {
                    return;
                }

                setError("Could not load expenses.");
            } finally {
                // Only clear loading if this request wasn't cancelled;
                // otherwise the newer request is responsible for it.
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        fetchExpenseAmount();

        // Cleanup: cancel the in-flight request when dependencies change
        // or the component unmounts.
        return () => controller.abort();
    }, [
        session,
        dateRange,
        customStartDate,
        customEndDate,
        dataVersion,
    ]);

    // ---- Event handlers -------------------------------------------------

    /**
     * Called when the card is clicked (or activated via keyboard).
     * Intended to navigate to the detailed expenses report.
     */
    function handleCardClick() {
        setIsDetailsOpen(true);
    }

    // ---- Render ---------------------------------------------------------

    return (
        <>
            {/* The card acts as a button. role/tabIndex/onKeyDown make it
                accessible: focusable and activatable with Enter or Space. */}
            <div
                className="summary-card expense-card"
                role="button"
                tabIndex={0}
                onClick={handleCardClick}
                onKeyDown={(event) => {
                    if (event.target !== event.currentTarget) {
                        return;
                    }

                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        handleCardClick();
                    }
                }}
            >
                {/* Header: title + range selector */}
                <div className="summary-card-header">
                    <h2>Expenses</h2>

                    <CardDateRangeSelect
                        id="expense-date-range"
                        dateRange={dateRange}
                        onDateRangeChange={setDateRange}
                    />
                </div>

                {/* Custom range date pickers (only shown for "Custom") */}
                <CardCustomDates
                    dateRange={dateRange}
                    customStartDate={customStartDate}
                    customEndDate={customEndDate}
                    onCustomStartDateChange={setCustomStartDate}
                    onCustomEndDateChange={setCustomEndDate}
                />

                {/* Total: shows loading state, error, or the formatted amount */}
                <div className="summary-card-total">
                    {loading ? (
                        <p></p>
                    ) : error ? (
                        <p>{error}</p>
                    ) : (
                        <p>
                            {formatCurrency(amount)}
                        </p>
                    )}
                </div>

                {/* Footer: label for the period + call to action */}
                <p className="summary-card-footer">
                    {getRangeLabel(dateRange)}
                    {" · "}View report →
                </p>
            </div>

            {/* Render the details modal when the card is clicked */}
            {isDetailsOpen && (
                <ExpenseDetailsWindow
                    dateRange={dateRange}
                    onDateRangeChange={setDateRange}
                    customStartDate={customStartDate}
                    customEndDate={customEndDate}
                    onCustomStartDateChange={setCustomStartDate}
                    onCustomEndDateChange={setCustomEndDate}
                    onClose={() => {
                        setIsDetailsOpen(false);
                        onDetailsClosed();
                    }}
                />
            )}
        </>
    );
}

export default ExpenseCard;