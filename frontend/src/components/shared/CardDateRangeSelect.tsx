import type { ExpenseDateRange } from "../../types/expense";
import { formatDate } from "../../utils/expenseDateRange";
import "./summary-card.css";

interface CardDateRangeSelectProps {
    // Used for the select's id, so two cards on a page don't clash.
    id: string;
    dateRange: ExpenseDateRange;
    onDateRangeChange: (range: ExpenseDateRange) => void;
    customStartDate: string;
    customEndDate: string;
    onCustomStartDateChange: (date: string) => void;
    onCustomEndDateChange: (date: string) => void;
}

/** The range dropdown in a dashboard card's header. */
export function CardDateRangeSelect({
    id,
    dateRange,
    onDateRangeChange,
}: Pick<CardDateRangeSelectProps, "id" | "dateRange" | "onDateRangeChange">) {
    return (
        <select
            id={id}
            name={id}
            aria-label="Date range"
            value={dateRange}
            onChange={(event) => onDateRangeChange(event.target.value as ExpenseDateRange)}
            // The card opens its window on click; using the select must not.
            onClick={(event) => event.stopPropagation()}
        >
            <option value="Week">Week</option>
            <option value="Month">Month</option>
            <option value="Year">Year</option>
            <option value="All">All</option>
            <option value="Custom">Custom</option>
        </select>
    );
}

/** A dashboard card's From/To inputs, shown only for a Custom range. */
export function CardCustomDates({
    dateRange,
    customStartDate,
    customEndDate,
    onCustomStartDateChange,
    onCustomEndDateChange,
}: Omit<CardDateRangeSelectProps, "id" | "onDateRangeChange">) {
    if (dateRange !== "Custom") {
        return null;
    }

    const today = formatDate(new Date());

    return (
        <div
            className="summary-card-date-inputs"
            onClick={(event) => event.stopPropagation()}
        >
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
    );
}
