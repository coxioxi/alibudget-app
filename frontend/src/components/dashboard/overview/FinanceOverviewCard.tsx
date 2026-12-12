import { API_BASE } from "../../../config";
/**
 * FinanceOverviewCard.tsx
 *
 * The large graph filling the rest of the dashboard: income and expenses as
 * bars per day or month, with the planned budget as a line across them, for
 * its own date range. Checkboxes (which double as the legend) show or hide
 * each series; hovering a period shows its figures.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { UserAuth } from "../../../context/AuthContext";
import { useDateRangeBounds } from "../../../hooks/useDateRangeBounds";
import type { Budget } from "../../../types/budget";
import type { Expense, ExpenseDateRange } from "../../../types/expense";
import type { Income } from "../../../types/income";
import { formatDisplayDate, getRangeLabel } from "../../../utils/expenseDateRange";
import { formatCurrency } from "../../../utils/expenseTotals";
import {
    getChartBuckets,
    getChartRange,
    getFinanceSeries,
    getFinanceTotals,
    type FinancePoint,
} from "../../../utils/financeSeries";
import { getTodayDate } from "../../../utils/recurringExpense";
import { CardCustomDates, CardDateRangeSelect } from "../../shared/CardDateRangeSelect";
import "../../shared/summary-card.css";
import "./FinanceOverviewCard.css";

interface FinanceOverviewCardProps {
    // Changes whenever data may have changed elsewhere, so the graph reloads.
    dataVersion: number;
}

type SeriesKey = "income" | "expenses" | "budget";

// Checked with the dataviz palette validator (colorblind-safe as a set).
const SERIES: { key: SeriesKey; label: string; color: string }[] = [
    { key: "income", label: "Income", color: "#0d9488" },
    { key: "expenses", label: "Expenses", color: "#dc2626" },
    { key: "budget", label: "Budget", color: "#7c3aed" },
];

const SERIES_COLOR = Object.fromEntries(SERIES.map(({ key, color }) => [key, color])) as Record<
    SeriesKey,
    string
>;

// Plot margins, in pixels.
const MARGIN = { top: 12, right: 12, bottom: 28, left: 56 };
const MAX_BAR_WIDTH = 24;
const BAR_GAP = 2;
const BAR_RADIUS = 4;

/** A round axis maximum and step: 1, 2, 2.5 or 5 × a power of ten. */
function getNiceScale(maxValue: number, targetTicks = 5) {
    if (maxValue <= 0) {
        return { max: 100, step: 25 };
    }

    const rough = maxValue / targetTicks;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? 10 * power;

    return { max: Math.ceil(maxValue / step) * step, step };
}

/** "$0", "$750", "$1.5k", "$12k", "$1.2M" for axis labels. */
function formatAxisAmount(value: number): string {
    if (value >= 1_000_000) {
        return `$${+(value / 1_000_000).toFixed(1)}M`;
    }

    if (value >= 1_000) {
        return `$${+(value / 1_000).toFixed(1)}k`;
    }

    return `$${Math.round(value)}`;
}

function monthName(date: string, withYear: boolean): string {
    const [year, month] = date.split("-").map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
        month: "short",
        ...(withYear ? { year: "numeric" } : {}),
    });
}

/** Short x-axis label: day numbers (month on the 1st), or month names. */
function getAxisLabel(point: FinancePoint, index: number): string {
    if (point.kind === "month") {
        const isJanuary = point.startDate.slice(5, 7) === "01";
        return monthName(point.startDate, index === 0 || isJanuary);
    }

    const day = Number(point.startDate.slice(8, 10));
    return index === 0 || day === 1 ? `${monthName(point.startDate, false)} ${day}` : String(day);
}

/** Full label for the tooltip. */
function getPeriodLabel(point: FinancePoint): string {
    if (point.kind === "day") {
        return formatDisplayDate(point.startDate);
    }

    const [year, month] = point.startDate.split("-").map(Number);
    return new Date(year, month - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

/** A bar with rounded top corners, square at the baseline. */
function barPath(x: number, y: number, width: number, height: number): string {
    const r = Math.min(BAR_RADIUS, width / 2, height);
    return [
        `M ${x} ${y + height}`,
        `V ${y + r}`,
        `Q ${x} ${y} ${x + r} ${y}`,
        `H ${x + width - r}`,
        `Q ${x + width} ${y} ${x + width} ${y + r}`,
        `V ${y + height}`,
        "Z",
    ].join(" ");
}

function FinanceOverviewCard({ dataVersion }: FinanceOverviewCardProps) {
    const { session } = UserAuth();

    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [incomes, setIncomes] = useState<Income[]>([]);
    const [budgets, setBudgets] = useState<Budget[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [dateRange, setDateRange] = useState<ExpenseDateRange>("Month");
    const [customStartDate, setCustomStartDate] = useState("");
    const [customEndDate, setCustomEndDate] = useState("");

    const [visible, setVisible] = useState<Record<SeriesKey, boolean>>({
        income: true,
        expenses: true,
        budget: true,
    });
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);

    // The plot's size, so the SVG fills whatever space the card has.
    const chartRef = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        const element = chartRef.current;

        if (!element) {
            return;
        }

        const observer = new ResizeObserver(([entry]) => {
            setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
        });
        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        async function fetchData() {
            if (!session) {
                setExpenses([]);
                setIncomes([]);
                setBudgets([]);
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const headers = { Authorization: `Bearer ${session.access_token}` };
                const responses = await Promise.all([
                    fetch(`${API_BASE}/api/expense?today=${getTodayDate()}`, {
                        headers,
                        signal: controller.signal,
                    }),
                    fetch(`${API_BASE}/api/income`, { headers, signal: controller.signal }),
                    fetch(`${API_BASE}/api/budget`, { headers, signal: controller.signal }),
                ]);

                if (responses.some((response) => !response.ok)) {
                    throw new Error("Failed to load the overview.");
                }

                const [expenseData, incomeData, budgetData] = await Promise.all(
                    responses.map((response) => response.json())
                );

                setExpenses(expenseData);
                setIncomes(incomeData);
                setBudgets(budgetData);
            } catch (err) {
                if (err instanceof Error && err.name === "AbortError") {
                    return;
                }

                setError("Could not load the overview.");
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

    const points = useMemo(() => {
        if (dateRangeError) {
            return [];
        }

        const range = getChartRange(dateBounds, expenses, incomes);
        return range ? getFinanceSeries(getChartBuckets(range), expenses, incomes, budgets) : [];
    }, [dateBounds, dateRangeError, expenses, incomes, budgets]);

    const totals = getFinanceTotals(points);
    const hasBudget = points.some((point) => point.budget != null);
    const hasData = points.some((point) => point.income > 0 || point.expenses > 0);
    const anyVisible = visible.income || visible.expenses || (visible.budget && hasBudget);

    // ---- Geometry ---------------------------------------------------------

    const plotWidth = Math.max(0, size.width - MARGIN.left - MARGIN.right);
    const plotHeight = Math.max(0, size.height - MARGIN.top - MARGIN.bottom);

    const maxValue = Math.max(
        0,
        ...points.flatMap((point) => [
            visible.income ? point.income : 0,
            visible.expenses ? point.expenses : 0,
            visible.budget ? point.budget ?? 0 : 0,
        ])
    );
    // A little headroom, so the tallest bar or the budget line never touches the top.
    const scale = getNiceScale(maxValue * 1.08);
    const ticks = Array.from({ length: Math.round(scale.max / scale.step) + 1 }, (_, i) => i * scale.step);
    const yOf = (value: number) => MARGIN.top + plotHeight - (value / scale.max) * plotHeight;

    const slotWidth = points.length > 0 ? plotWidth / points.length : 0;
    const barSeries = (["income", "expenses"] as const).filter((key) => visible[key]);
    const barWidth =
        barSeries.length > 0
            ? Math.max(1, Math.min(MAX_BAR_WIDTH, (slotWidth * 0.72 - BAR_GAP * (barSeries.length - 1)) / barSeries.length))
            : 0;
    const groupWidth = barWidth * barSeries.length + BAR_GAP * (barSeries.length - 1);

    // Show every n-th x label so they never overlap.
    const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(1, Math.floor(plotWidth / 56))));

    // The budget as a step line: flat across each period.
    const budgetPath = points
        .map((point, i) => {
            if (point.budget == null) {
                return "";
            }

            const x0 = MARGIN.left + i * slotWidth;
            const y = yOf(point.budget);
            return `${i === 0 ? "M" : "L"} ${x0} ${y} H ${x0 + slotWidth}`;
        })
        .join(" ");

    const hovered = hoverIndex != null ? points[hoverIndex] : null;
    const tooltipLeft =
        hoverIndex != null
            ? Math.min(Math.max(MARGIN.left + (hoverIndex + 0.5) * slotWidth, 110), size.width - 110)
            : 0;

    let message = "";
    if (loading) message = "Loading...";
    else if (error) message = error;
    else if (dateRangeError) message = dateRangeError;
    else if (!anyVisible) message = "Select at least one series to show.";
    else if (!hasData && !hasBudget) message = "No income or expenses in this range.";

    return (
        <section className="summary-card finance-overview-card" aria-label="Finance overview">
            <div className="finance-overview-header">
                <h2>Overview</h2>

                <div className="finance-overview-legend" role="group" aria-label="Show series">
                    {SERIES.map(({ key, label, color }) => (
                        <label key={key} className="finance-overview-toggle">
                            <input
                                type="checkbox"
                                aria-label={`Show ${label.toLowerCase()}`}
                                checked={visible[key]}
                                onChange={(event) =>
                                    setVisible((previous) => ({ ...previous, [key]: event.target.checked }))
                                }
                            />
                            <span
                                className={`finance-overview-swatch${key === "budget" ? " line" : ""}`}
                                style={{ backgroundColor: color }}
                                aria-hidden="true"
                            />
                            {label}
                        </label>
                    ))}
                </div>

                <CardDateRangeSelect
                    id="overview-date-range"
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

            <dl className="finance-overview-totals">
                <div>
                    <dt>Income</dt>
                    <dd>{formatCurrency(totals.income)}</dd>
                </div>
                <div>
                    <dt>Expenses</dt>
                    <dd>{formatCurrency(totals.expenses)}</dd>
                </div>
                <div>
                    <dt>Net</dt>
                    <dd className={totals.net < 0 ? "negative" : "positive"}>
                        {totals.net < 0 ? "−" : "+"}
                        {formatCurrency(Math.abs(totals.net))}
                    </dd>
                </div>
                <div className="finance-overview-range">{getRangeLabel(dateRange)}</div>
            </dl>

            <div className="finance-overview-chart" ref={chartRef}>
                {message ? (
                    <p className="finance-overview-message">{message}</p>
                ) : (
                    size.width > 0 && (
                        <svg
                            width={size.width}
                            height={size.height}
                            role="img"
                            aria-label={`Income ${formatCurrency(totals.income)}, expenses ${formatCurrency(totals.expenses)} for ${getRangeLabel(dateRange).toLowerCase()}`}
                            onMouseLeave={() => setHoverIndex(null)}
                        >
                            {/* Recessive grid and money axis. */}
                            {ticks.map((tick) => (
                                <g key={tick}>
                                    <line
                                        className="finance-overview-grid"
                                        x1={MARGIN.left}
                                        x2={MARGIN.left + plotWidth}
                                        y1={yOf(tick)}
                                        y2={yOf(tick)}
                                    />
                                    <text
                                        className="finance-overview-axis"
                                        x={MARGIN.left - 8}
                                        y={yOf(tick)}
                                        textAnchor="end"
                                        dominantBaseline="middle"
                                    >
                                        {formatAxisAmount(tick)}
                                    </text>
                                </g>
                            ))}

                            {hoverIndex != null && (
                                <rect
                                    className="finance-overview-hover"
                                    x={MARGIN.left + hoverIndex * slotWidth}
                                    y={MARGIN.top}
                                    width={slotWidth}
                                    height={plotHeight}
                                />
                            )}

                            {points.map((point, i) => {
                                const groupX = MARGIN.left + i * slotWidth + (slotWidth - groupWidth) / 2;

                                return (
                                    <g key={point.startDate}>
                                        {barSeries.map((key, j) => {
                                            const value = point[key];

                                            if (value <= 0) {
                                                return null;
                                            }

                                            const y = yOf(value);
                                            return (
                                                <path
                                                    key={key}
                                                    d={barPath(
                                                        groupX + j * (barWidth + BAR_GAP),
                                                        y,
                                                        barWidth,
                                                        MARGIN.top + plotHeight - y
                                                    )}
                                                    fill={SERIES_COLOR[key]}
                                                />
                                            );
                                        })}

                                        {i % labelEvery === 0 && (
                                            <text
                                                className="finance-overview-axis"
                                                x={MARGIN.left + (i + 0.5) * slotWidth}
                                                y={MARGIN.top + plotHeight + 18}
                                                textAnchor="middle"
                                            >
                                                {getAxisLabel(point, i)}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}

                            {/* Baseline. */}
                            <line
                                className="finance-overview-baseline"
                                x1={MARGIN.left}
                                x2={MARGIN.left + plotWidth}
                                y1={MARGIN.top + plotHeight}
                                y2={MARGIN.top + plotHeight}
                            />

                            {visible.budget && hasBudget && (
                                <path
                                    className="finance-overview-budget"
                                    d={budgetPath}
                                    stroke={SERIES_COLOR.budget}
                                />
                            )}

                            {/* Hover targets: the whole height of each period. */}
                            {points.map((point, i) => (
                                <rect
                                    key={point.startDate}
                                    x={MARGIN.left + i * slotWidth}
                                    y={MARGIN.top}
                                    width={slotWidth}
                                    height={plotHeight}
                                    fill="transparent"
                                    onMouseEnter={() => setHoverIndex(i)}
                                />
                            ))}
                        </svg>
                    )
                )}

                {hovered && !message && (
                    <div className="finance-overview-tooltip" style={{ left: tooltipLeft }} role="status">
                        <strong>{getPeriodLabel(hovered)}</strong>
                        {SERIES.filter(({ key }) => visible[key] && (key !== "budget" || hovered.budget != null)).map(
                            ({ key, label, color }) => (
                                <span key={key} className="finance-overview-tooltip-row">
                                    <span
                                        className={`finance-overview-swatch${key === "budget" ? " line" : ""}`}
                                        style={{ backgroundColor: color }}
                                        aria-hidden="true"
                                    />
                                    {label}
                                    <span className="finance-overview-tooltip-value">
                                        {formatCurrency(hovered[key] ?? 0)}
                                    </span>
                                </span>
                            )
                        )}
                        {visible.expenses && visible.budget && hovered.budget != null && (
                            <span className="finance-overview-tooltip-note">
                                {hovered.expenses > hovered.budget
                                    ? `${formatCurrency(hovered.expenses - hovered.budget)} over budget`
                                    : `${formatCurrency(hovered.budget - hovered.expenses)} under budget`}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}

export default FinanceOverviewCard;
