import type { ExpenseDateRange } from "../../types/expense";
import { getRangeLabel } from "../../utils/expenseDateRange";
import { formatCurrency } from "../../utils/expenseTotals";
import "./details-window.css";

interface DateRangeSummaryProps {
    // e.g. "Total fixed expenses" or "Total income".
    title: string;
    amount: number;
    // Shows "—" instead of the amount while loading or after an error.
    hideAmount: boolean;
    dateRangeError: string;
    dateRange: ExpenseDateRange;
    onDateRangeChange: (range: ExpenseDateRange) => void;
    customStartDate: string;
    customEndDate: string;
    onCustomStartDateChange: (date: string) => void;
    onCustomEndDateChange: (date: string) => void;
}

/**
 * The summary card at the top of a details window: the total for the
 * selected date range, with the range selector (and Custom dates) beside it.
 */
function DateRangeSummary({
    title,
    amount,
    hideAmount,
    dateRangeError,
    dateRange,
    onDateRangeChange,
    customStartDate,
    customEndDate,
    onCustomStartDateChange,
    onCustomEndDateChange,
}: DateRangeSummaryProps) {
    const today = new Date().toLocaleDateString("en-CA");

    return (
        <div className="details-summary">
            <div className="details-summary-top">
                <div aria-live="polite">
                    <p className="details-eyebrow">{getRangeLabel(dateRange)}</p>

                    <p className="details-summary-title">{title}</p>

                    <p className="details-amount">
                        {hideAmount ? "—" : formatCurrency(amount)}
                    </p>

                    {dateRangeError && (
                        <p className="details-summary-hint">{dateRangeError}</p>
                    )}
                </div>

                <div className="details-date-range">
                    <label htmlFor="details-date-range">Date range</label>

                    <select
                        id="details-date-range"
                        value={dateRange}
                        onChange={(event) =>
                            onDateRangeChange(event.target.value as ExpenseDateRange)
                        }
                    >
                        <option value="Week">Week</option>
                        <option value="Month">Month</option>
                        <option value="Year">Year</option>
                        <option value="All">All</option>
                        <option value="Custom">Custom</option>
                    </select>
                </div>
            </div>

            {dateRange === "Custom" && (
                <div className="details-custom-dates">
                    <label>
                        From
                        <input
                            type="date"
                            value={customStartDate}
                            max={customEndDate || today}
                            onChange={(event) => onCustomStartDateChange(event.target.value)}
                        />
                    </label>

                    <label>
                        To
                        <input
                            type="date"
                            value={customEndDate}
                            min={customStartDate || undefined}
                            max={today}
                            onChange={(event) => onCustomEndDateChange(event.target.value)}
                        />
                    </label>
                </div>
            )}
        </div>
    );
}

export default DateRangeSummary;
