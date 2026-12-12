import { API_BASE } from "../../../config";
/**
 * CategorySpendingCard.tsx
 *
 * A dashboard card showing how spending in the selected date range splits
 * across categories: a pie (drawn as a ring, with the total in the middle)
 * in each category's own color, and a list with each category's color,
 * name, amount and share. Includes every expense type, like ExpenseCard.
 */

import { useEffect, useMemo, useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import { useDateRangeBounds } from "../../../hooks/useDateRangeBounds";
import type { Category } from "../../../types/category";
import type { Expense, ExpenseDateRange } from "../../../types/expense";
import { getCategoryColor } from "../../../utils/categoryColor";
import {
    filterExpensesByDateRange,
    getCategorySpending,
    type CategorySpending,
} from "../../../utils/categorySpending";
import { getRangeLabel } from "../../../utils/expenseDateRange";
import { formatCurrency } from "../../../utils/expenseTotals";
import { getTodayDate } from "../../../utils/recurringExpense";
import { CardCustomDates, CardDateRangeSelect } from "../../shared/CardDateRangeSelect";
import "../../shared/summary-card.css";
import "./CategorySpendingCard.css";

interface CategorySpendingCardProps {
    // Changes whenever expenses may have changed elsewhere, so the card reloads.
    dataVersion: number;
}

// Ring geometry, in SVG units (the SVG scales to fit the card).
const SIZE = 160;
const CENTER = SIZE / 2;
const OUTER_RADIUS = 78;
const INNER_RADIUS = 50;

function pointOnCircle(radius: number, angle: number) {
    return {
        x: CENTER + radius * Math.cos(angle),
        y: CENTER + radius * Math.sin(angle),
    };
}

/** A ring slice from one angle to another (radians, clockwise from 3 o'clock). */
function slicePath(startAngle: number, endAngle: number): string {
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    const outerStart = pointOnCircle(OUTER_RADIUS, startAngle);
    const outerEnd = pointOnCircle(OUTER_RADIUS, endAngle);
    const innerEnd = pointOnCircle(INNER_RADIUS, endAngle);
    const innerStart = pointOnCircle(INNER_RADIUS, startAngle);

    return [
        `M ${outerStart.x} ${outerStart.y}`,
        `A ${OUTER_RADIUS} ${OUTER_RADIUS} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
        `L ${innerEnd.x} ${innerEnd.y}`,
        `A ${INNER_RADIUS} ${INNER_RADIUS} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
        "Z",
    ].join(" ");
}

/** The whole ring, for when one category has all the spending. */
function fullRingPath(): string {
    const circle = (radius: number, sweep: 0 | 1) =>
        `M ${CENTER - radius} ${CENTER} ` +
        `a ${radius} ${radius} 0 1 ${sweep} ${radius * 2} 0 ` +
        `a ${radius} ${radius} 0 1 ${sweep} ${-radius * 2} 0`;

    return `${circle(OUTER_RADIUS, 1)} ${circle(INNER_RADIUS, 0)} Z`;
}

function formatShare(share: number): string {
    const percent = share * 100;
    return percent > 0 && percent < 0.1 ? "<0.1%" : `${percent.toFixed(1)}%`;
}

function CategorySpendingCard({ dataVersion }: CategorySpendingCardProps) {
    const { session } = UserAuth();

    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [dateRange, setDateRange] = useState<ExpenseDateRange>("Month");
    const [customStartDate, setCustomStartDate] = useState("");
    const [customEndDate, setCustomEndDate] = useState("");

    // The category being hovered or focused, shown in the middle of the ring.
    const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        async function fetchData() {
            if (!session) {
                setExpenses([]);
                setCategories([]);
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const headers = { Authorization: `Bearer ${session.access_token}` };
                const [expenseResponse, categoryResponse] = await Promise.all([
                    fetch(`${API_BASE}/api/expense?today=${getTodayDate()}`, {
                        headers,
                        signal: controller.signal,
                    }),
                    fetch(`${API_BASE}/api/category`, {
                        headers,
                        signal: controller.signal,
                    }),
                ]);

                if (!expenseResponse.ok || !categoryResponse.ok) {
                    throw new Error("Failed to load spending by category.");
                }

                setExpenses(await expenseResponse.json());
                setCategories(await categoryResponse.json());
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") {
                    return;
                }

                setError("Could not load spending.");
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void fetchData();

        return () => controller.abort();
    }, [session, dataVersion]);

    const { dateBounds, dateRangeError } = useDateRangeBounds(
        dateRange,
        customStartDate,
        customEndDate
    );

    const spending = useMemo(
        () =>
            dateRangeError
                ? []
                : getCategorySpending(filterExpensesByDateRange(expenses, dateBounds), categories),
        [expenses, categories, dateBounds, dateRangeError]
    );

    const totalSpent = spending.reduce((sum, item) => sum + Math.round(item.total * 100), 0) / 100;

    // Each slice's start and end angle, starting at 12 o'clock and going clockwise.
    const slices = useMemo(() => {
        let angle = -Math.PI / 2;

        return spending.map((item) => {
            const startAngle = angle;
            angle += item.share * 2 * Math.PI;
            return { item, startAngle, endAngle: angle };
        });
    }, [spending]);

    const activeItem: CategorySpending | undefined = spending.find(
        (item) => item.category.id === activeCategoryId
    );

    const chartLabel = spending
        .map((item) => `${item.category.name} ${formatCurrency(item.total)} (${formatShare(item.share)})`)
        .join(", ");

    return (
        <section className="summary-card category-spending-card" aria-label="Spending by category">
            <div className="summary-card-header">
                <h2>Spending by category</h2>

                <CardDateRangeSelect
                    id="category-spending-date-range"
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

            {loading ? (
                <p className="category-spending-message">Loading...</p>
            ) : error ? (
                <p className="category-spending-message">{error}</p>
            ) : dateRangeError ? (
                <p className="category-spending-message">{dateRangeError}</p>
            ) : spending.length === 0 ? (
                <p className="category-spending-message">No expenses in this range.</p>
            ) : (
                <div className="category-spending-body">
                    <div className="category-spending-chart">
                        <svg
                            viewBox={`0 0 ${SIZE} ${SIZE}`}
                            role="img"
                            aria-label={`Spending by category: ${chartLabel}`}
                        >
                            {slices.map(({ item, startAngle, endAngle }) => {
                                const isActive = item.category.id === activeCategoryId;
                                const isOnly = slices.length === 1;

                                return (
                                    <path
                                        key={item.category.id}
                                        d={isOnly ? fullRingPath() : slicePath(startAngle, endAngle)}
                                        style={
                                            {
                                                "--category-color": getCategoryColor(item.category),
                                            } as React.CSSProperties
                                        }
                                        fillRule="evenodd"
                                        className={`category-spending-slice${
                                            activeCategoryId && !isActive ? " dimmed" : ""
                                        }`}
                                        onMouseEnter={() => setActiveCategoryId(item.category.id)}
                                        onMouseLeave={() => setActiveCategoryId(null)}
                                    >
                                        <title>
                                            {`${item.category.name}: ${formatCurrency(item.total)} (${formatShare(item.share)})`}
                                        </title>
                                    </path>
                                );
                            })}
                        </svg>

                        {/* The middle of the ring: the total, or the hovered category. */}
                        <div className="category-spending-center" aria-hidden="true">
                            {activeItem ? (
                                <>
                                    <span className="category-spending-center-label">
                                        {activeItem.category.name}
                                    </span>
                                    <span className="category-spending-center-amount">
                                        {formatCurrency(activeItem.total)}
                                    </span>
                                    <span className="category-spending-center-label">
                                        {formatShare(activeItem.share)}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <span className="category-spending-center-label">Total spent</span>
                                    <span className="category-spending-center-amount">
                                        {formatCurrency(totalSpent)}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>

                    <ul className="category-spending-list">
                        {spending.map((item) => (
                            <li
                                key={item.category.id}
                                tabIndex={0}
                                className={`category-spending-row${
                                    item.category.id === activeCategoryId ? " active" : ""
                                }`}
                                onMouseEnter={() => setActiveCategoryId(item.category.id)}
                                onMouseLeave={() => setActiveCategoryId(null)}
                                onFocus={() => setActiveCategoryId(item.category.id)}
                                onBlur={() => setActiveCategoryId(null)}
                            >
                                <span
                                    className="category-spending-swatch"
                                    style={
                                        {
                                            "--category-color": getCategoryColor(item.category),
                                        } as React.CSSProperties
                                    }
                                    aria-hidden="true"
                                />
                                <span className="category-spending-name">{item.category.name}</span>
                                <span className="category-spending-amount">
                                    {formatCurrency(item.total)}
                                </span>
                                <span className="category-spending-share">
                                    {formatShare(item.share)}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <p className="summary-card-footer">{getRangeLabel(dateRange)}</p>
        </section>
    );
}

export default CategorySpendingCard;
