import { API_BASE } from "../../../config";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    closestCenter,
    DndContext,
    DragOverlay,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type Announcements,
    type DragEndEvent,
    type DragStartEvent,
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { UserAuth } from "../../../context/AuthContext";
import type { Category } from "../../../types/category";
import type {Expense, ExpenseDateRange, ExpenseTab } from "../../../types/expense";
import { useDateRangeBounds } from "../../../hooks/useDateRangeBounds";
import { getTodayDate } from "../../../utils/recurringExpense";
import { getPeriodBounds } from "../../../utils/expenseDateRange";
import { sumExpenseAmounts } from "../../../utils/expenseTotals";
import { filterExpensesByDateRange } from "../../../utils/categorySpending";
import { getExpenseType, getExpenseTypeForTab } from "../../../utils/expenseType";
import { getCategoryColor } from "../../../utils/categoryColor";
import {
    getCategoryOrderField,
    sortCategoriesByIds,
    sortCategoriesForTab,
} from "../../../utils/category";
import type { CreditCard } from "../../../types/creditCard";
import ExpenseCategorySection from "../categories/ExpenseCategorySection";
import "../../shared/modal.css";
import DetailsWindow from "../../shared/DetailsWindow";
import DateRangeSummary from "../../shared/DateRangeSummary";
import "./ExpenseDetailsWindow.css";
import ExpenseForm from "./ExpenseForm";
import CategoryForm from "../categories/CategoryForm";
import CreditCardForm from "../creditCards/CreditCardForm";
import CreditCardList from "../creditCards/CreditCardList";

interface ExpenseDetailsWindowProps {
    dateRange: ExpenseDateRange;
    onDateRangeChange: (range: ExpenseDateRange) => void;
    customStartDate: string;
    customEndDate: string;
    onCustomStartDateChange: (date: string) => void;
    onCustomEndDateChange: (date: string) => void;
    onClose: () => void;
}

const tabs: ExpenseTab[] = ["Non-Fixed", "Fixed", "Credit Card"];

// The body PATCH /api/expense/{id} expects. It replaces every field, so
// callers pass the whole expense with only their change applied.
function toSaveExpenseRequest(expense: Expense) {
    return {
        amount: expense.amount,
        description: expense.description,
        expenseType: expense.expenseType,
        creditCardId: expense.creditCardId,
        date: expense.date,
        dueDate: expense.dueDate,
        categoryId: expense.category.id,
        paidDate: expense.paidDate,
        frequency: expense.frequency,
    };
}

// Each expense has exactly one type, so it shows on exactly one tab.
function belongsToTab(expense: Expense, tab: ExpenseTab): boolean {
    return getExpenseType(expense) === getExpenseTypeForTab(tab);
}

function ExpenseDetailsWindow({
    dateRange,
    onDateRangeChange,
    customStartDate,
    customEndDate,
    onCustomStartDateChange,
    onCustomEndDateChange,
    onClose,
}: ExpenseDetailsWindowProps) {
    const { session } = UserAuth();

    const [activeTab, setActiveTab] = useState<ExpenseTab>("Non-Fixed");
    const [categories, setCategories] = useState<Category[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [categoryError, setCategoryError] = useState("");
    const [loadingExpenses, setLoadingExpenses] = useState(true);
    const [expenseError, setExpenseError] = useState("");
    const [showExpenseForm, setShowExpenseForm] = useState(false);
    const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);

    // Credit Card tab: the list of cards, or one card's expenses once a card
    // is selected (selectedCreditCardId set).
    const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
    const [loadingCreditCards, setLoadingCreditCards] = useState(true);
    const [creditCardError, setCreditCardError] = useState("");
    const [selectedCreditCardId, setSelectedCreditCardId] = useState<string | null>(null);
    const [showCreditCardForm, setShowCreditCardForm] = useState(false);
    const [creditCardToEdit, setCreditCardToEdit] = useState<CreditCard | null>(null);

    const selectedCreditCard =
        activeTab === "Credit Card"
            ? creditCards.find((creditCard) => creditCard.id === selectedCreditCardId) ?? null
            : null;
    const isCreditCardList = activeTab === "Credit Card" && !selectedCreditCard;
    const [showCategoryForm, setShowCategoryForm] = useState(false);

    // Sections are keyed by category id, so appending keeps existing
    // sections (and their expanded state) mounted.
    const handleCategoryCreated = useCallback((category: Category) => {
        setCategories((previousCategories) => [...previousCategories, category]);
    }, []);

    const [categoryToEdit, setCategoryToEdit] = useState<Category | null>(null);

    // Expenses embed their category, so keep those copies in sync too.
    const handleCategoryUpdated = useCallback((updatedCategory: Category) => {
        setCategories((previousCategories) =>
            previousCategories.map((category) =>
                category.id === updatedCategory.id ? updatedCategory : category
            )
        );
        setExpenses((previousExpenses) =>
            previousExpenses.map((expense) =>
                expense.category?.id === updatedCategory.id
                    ? { ...expense, category: updatedCategory }
                    : expense
            )
        );
    }, []);

    // ---- Category drag and drop -----------------------------------------

    const [draggedCategoryId, setDraggedCategoryId] = useState<string | null>(null);
    // Read by the Escape handler, which must not close the window while
    // Escape is cancelling a keyboard drag.
    const isDraggingCategoryRef = useRef(false);

    const dragSensors = useSensors(
        // A few pixels of movement before a drag starts, so a plain click on
        // the handle does nothing.
        useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // Open category sections, tracked per view (each tab, and each credit
    // card) so opening one doesn't open it elsewhere. Lives here because the
    // same section components are reused when the view changes.
    const expandedViewKey = selectedCreditCard
        ? `credit-card:${selectedCreditCard.id}`
        : activeTab;
    const [expandedCategoryIds, setExpandedCategoryIds] = useState<
        Record<string, ReadonlySet<string>>
    >({});

    const toggleCategoryExpanded = useCallback(
        (categoryId: string) => {
            setExpandedCategoryIds((previous) => {
                const viewIds = new Set(previous[expandedViewKey]);

                if (viewIds.has(categoryId)) {
                    viewIds.delete(categoryId);
                } else {
                    viewIds.add(categoryId);
                }

                return { ...previous, [expandedViewKey]: viewIds };
            });
        },
        [expandedViewKey]
    );

    // Each tab has its own saved order, and each credit card its own; the
    // list is sorted for the current view.
    const orderedCategories = useMemo(() => {
        const tabOrder = sortCategoriesForTab(categories, activeTab);

        return selectedCreditCard
            ? sortCategoriesByIds(categories, selectedCreditCard.categoryPositions, tabOrder)
            : tabOrder;
    }, [categories, activeTab, selectedCreditCard]);

    const getCategoryName = useCallback(
        (id: string | number) =>
            categories.find((category) => category.id === id)?.name ?? "category",
        [categories]
    );

    // Screen reader messages that use category names instead of ids.
    const dragAnnouncements: Announcements = useMemo(
        () => ({
            onDragStart: ({ active }) =>
                `Picked up ${getCategoryName(active.id)}.`,
            onDragOver: ({ active, over }) =>
                over
                    ? `${getCategoryName(active.id)} is over ${getCategoryName(over.id)}.`
                    : `${getCategoryName(active.id)} is no longer over a category.`,
            onDragEnd: ({ active, over }) =>
                over
                    ? `${getCategoryName(active.id)} was dropped at the position of ${getCategoryName(over.id)}.`
                    : `${getCategoryName(active.id)} was dropped.`,
            onDragCancel: ({ active }) =>
                `Moving ${getCategoryName(active.id)} was cancelled.`,
        }),
        [getCategoryName]
    );

    function handleCategoryDragStart({ active }: DragStartEvent) {
        isDraggingCategoryRef.current = true;
        setDraggedCategoryId(String(active.id));
    }

    function handleCategoryDragCancel() {
        isDraggingCategoryRef.current = false;
        setDraggedCategoryId(null);
    }

    // Reorders right away, then saves; if saving fails the previous order
    // comes back so nothing is silently lost.
    async function handleCategoryDragEnd({ active, over }: DragEndEvent) {
        isDraggingCategoryRef.current = false;
        setDraggedCategoryId(null);

        if (!session || !over || active.id === over.id) {
            return;
        }

        const reorderedIds = arrayMove(
            orderedCategories.map((category) => category.id),
            orderedCategories.findIndex((category) => category.id === active.id),
            orderedCategories.findIndex((category) => category.id === over.id)
        );

        if (selectedCreditCard) {
            await saveCreditCardCategoryOrder(selectedCreditCard, reorderedIds);
            return;
        }

        const previousCategories = categories;
        const orderField = getCategoryOrderField(activeTab);

        // The list is sorted from these positions, so set them right away
        // for this tab only; the other tab's order is untouched.
        const positions = new Map(reorderedIds.map((id, position) => [id, position]));
        const reorderedCategories = previousCategories.map((category) => ({
            ...category,
            [orderField]: positions.get(category.id) ?? null,
        }));

        setCategories(reorderedCategories);

        try {
            const response = await fetch(
                `${API_BASE}/api/category/order`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify({
                        categoryIds: reorderedIds,
                        isFixed: orderField === "fixedDisplayOrder",
                    }),
                }
            );

            if (!response.ok) {
                throw new Error("Failed to save the category order.");
            }

            // Use the positions the backend saved.
            const savedCategories: Category[] = await response.json();
            const savedById = new Map(
                savedCategories.map((category) => [category.id, category])
            );

            setCategories((currentCategories) =>
                currentCategories.map((category) => {
                    const saved = savedById.get(category.id);

                    return saved
                        ? {
                              ...category,
                              fixedDisplayOrder: saved.fixedDisplayOrder,
                              nonFixedDisplayOrder: saved.nonFixedDisplayOrder,
                          }
                        : category;
                })
            );
        } catch (err) {
            console.error(err);
            // Only undo if nothing changed the list since; a later reorder
            // sends the complete order again anyway.
            setCategories((currentCategories) =>
                currentCategories === reorderedCategories
                    ? previousCategories
                    : currentCategories
            );
            window.alert("Could not save the new category order. Please try again.");
        }
    }

    // A credit card keeps its own category order on the card.
    async function saveCreditCardCategoryOrder(
        creditCard: CreditCard,
        categoryOrder: string[]
    ) {
        if (!session) {
            return;
        }

        const previousCreditCards = creditCards;
        const reorderedCreditCards = previousCreditCards.map((currentCreditCard) =>
            currentCreditCard.id === creditCard.id
                ? { ...currentCreditCard, categoryPositions: categoryOrder }
                : currentCreditCard
        );

        setCreditCards(reorderedCreditCards);

        try {
            const response = await fetch(
                `${API_BASE}/api/creditCard/order`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${session.access_token}`,
                    },
                    body: JSON.stringify({ id: creditCard.id, categoryOrder }),
                }
            );

            if (!response.ok) {
                throw new Error("Failed to save the credit card's category order.");
            }
        } catch (err) {
            console.error(err);
            // Only undo if nothing changed the cards since.
            setCreditCards((currentCreditCards) =>
                currentCreditCards === reorderedCreditCards
                    ? previousCreditCards
                    : currentCreditCards
            );
            window.alert("Could not save the new category order. Please try again.");
        }
    }

    const draggedCategory = categories.find(
        (category) => category.id === draggedCategoryId
    );

    // Create adds the card; edit replaces it with the saved version.
    const handleCreditCardSaved = useCallback((savedCreditCard: CreditCard) => {
        setCreditCards((previousCreditCards) =>
            previousCreditCards.some((creditCard) => creditCard.id === savedCreditCard.id)
                ? previousCreditCards.map((creditCard) =>
                      creditCard.id === savedCreditCard.id ? savedCreditCard : creditCard
                  )
                : [...previousCreditCards, savedCreditCard]
        );
    }, []);

    const handleDeleteCreditCard = useCallback(
        async (creditCard: CreditCard) => {
            if (!session) {
                return;
            }

            // The backend deletes the card's expenses along with it, so say how
            // many (counting every expense, not just the current date range).
            const expenseCount = expenses.filter(
                (expense) => expense.creditCardId === creditCard.id
            ).length;

            const confirmed = window.confirm(
                expenseCount > 0
                    ? `Deleting "${creditCard.bankName}" will also delete its ${expenseCount} ${
                          expenseCount === 1 ? "expense" : "expenses"
                      }. This can't be undone. Continue?`
                    : `Are you sure you want to delete "${creditCard.bankName}"?`
            );

            if (!confirmed) {
                return;
            }

            try {
                const response = await fetch(
                    `${API_BASE}/api/creditCard/${creditCard.id}`,
                    {
                        method: "DELETE",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to delete credit card.");
                }

                setCreditCards((previousCreditCards) =>
                    previousCreditCards.filter(
                        (currentCreditCard) => currentCreditCard.id !== creditCard.id
                    )
                );
                setExpenses((previousExpenses) =>
                    previousExpenses.filter(
                        (expense) => expense.creditCardId !== creditCard.id
                    )
                );
            } catch (err) {
                console.error(err);
                window.alert(
                    `Could not delete "${creditCard.bankName}". Please try again.`
                );
            }
        },
        [session, expenses]
    );

    const handleDeleteCategory = useCallback(
        async (category: Category) => {
            if (!session) {
                return;
            }

            // Checked against every expense, not just the current tab and range.
            const expenseCount = expenses.filter(
                (expense) => expense.category?.id === category.id
            ).length;

            if (expenseCount > 0) {
                window.alert(
                    `"${category.name}" still has ${expenseCount} ${
                        expenseCount === 1 ? "expense" : "expenses"
                    }. Move or delete ${
                        expenseCount === 1 ? "it" : "them"
                    } before deleting the category.`
                );
                return;
            }

            const confirmed = window.confirm(
                `Are you sure you want to delete the "${category.name}" category?`
            );

            if (!confirmed) {
                return;
            }

            try {
                const response = await fetch(
                    `${API_BASE}/api/category/${category.id}`,
                    {
                        method: "DELETE",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to delete category.");
                }

                setCategories((previousCategories) =>
                    previousCategories.filter(
                        (currentCategory) => currentCategory.id !== category.id
                    )
                );
            } catch (err) {
                console.error(err);
                window.alert(
                    `Could not delete the "${category.name}" category. Please try again.`
                );
            }
        },
        [session, expenses]
    );

    useEffect(() => {
        const controller = new AbortController();

        async function fetchCategories() {
            if (!session) {
                setCategories([]);
                setLoadingCategories(false);
                return;
            }

            setLoadingCategories(true);
            setCategoryError("");

            try {
                const response = await fetch(
                    `${API_BASE}/api/category`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                        signal: controller.signal,
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch categories.");
                }

                const data: Category[] = await response.json();
                setCategories(data);
            } catch (error) {
                if (
                    error instanceof Error &&
                    error.name === "AbortError"
                ) {
                    return;
                }

                setCategoryError("Could not load categories.");
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingCategories(false);
                }
            }
        }

        void fetchCategories();

        return () => controller.abort();
    }, [session]);

    useEffect(() => {
        const controller = new AbortController();

        async function fetchCreditCards() {
            if (!session) {
                setCreditCards([]);
                setLoadingCreditCards(false);
                return;
            }

            setLoadingCreditCards(true);
            setCreditCardError("");

            try {
                const response = await fetch(
                    `${API_BASE}/api/creditCard`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                        signal: controller.signal,
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch credit cards.");
                }

                const data: CreditCard[] = await response.json();
                setCreditCards(data);
            } catch (error) {
                if (
                    error instanceof Error &&
                    error.name === "AbortError"
                ) {
                    return;
                }

                setCreditCardError("Could not load credit cards.");
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingCreditCards(false);
                }
            }
        }

        void fetchCreditCards();

        return () => controller.abort();
    }, [session]);

    const fetchExpenses = useCallback(
        async (signal?: AbortSignal): Promise<void> => {
            if (!session) {
                setExpenses([]);
                setLoadingExpenses(false);
                return;
            }

            setLoadingExpenses(true);
            setExpenseError("");

            try {
                // The backend moves paid recurring expenses whose period has
                // ended to their next period, using the user's local date.
                const response = await fetch(
                    `${API_BASE}/api/expense?today=${getTodayDate()}`,
                    {
                        method: "GET",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                        signal,
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to fetch expenses.");
                }

                const data: Expense[] = await response.json();
                setExpenses(data);
            } catch (error) {
                if (
                    error instanceof Error &&
                    error.name === "AbortError"
                ) {
                    return;
                }

                setExpenseError("Could not load expenses.");
            } finally {
                if (!signal?.aborted) {
                    setLoadingExpenses(false);
                }
            }
        },
        [session]
    );

    
    const handlePaidChange = useCallback(
        async (expense: Expense, markAsPaid: boolean): Promise<void> => {
            if (!session) {
                return;
            }

            // Paid on today's local date; null means unpaid.
            const today = getTodayDate();
            const paidDate = markAsPaid ? today : null;

            let savedExpense: Expense;

            try {
                // PATCH replaces every field, so send the others unchanged.
                const response = await fetch(
                    `${API_BASE}/api/expense/${expense.id}?today=${today}`,
                    {
                        method: "PATCH",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${session.access_token}`,
                        },
                        body: JSON.stringify(
                            toSaveExpenseRequest({
                                ...expense,
                                paidDate,
                                // A fixed expense's date is its paid date, so it
                                // shows up in the date range it was paid in.
                                date:
                                    getExpenseType(expense) === "FIXED"
                                        ? paidDate
                                        : expense.date,
                            })
                        ),
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to update expense payment status.");
                }

                savedExpense = await response.json();
            } catch (err) {
                // The checkbox reads paidDate from state, so leaving state
                // untouched keeps it showing the last saved status.
                console.error(err);
                window.alert(
                    `Could not update the payment status of "${expense.description}". Please try again.`
                );
                return;
            }

            setExpenses((previousExpenses) =>
                previousExpenses.map((currentExpense) =>
                    currentExpense.id === expense.id
                        ? savedExpense
                        : currentExpense
                )
            );
        },
        [session]
    );


    // Skips an overdue recurring expense to its next due date, unpaid. The
    // backend advances it along its schedule.
    const handleMoveToNextCycle = useCallback(
        async (expense: Expense): Promise<void> => {
            if (!session) {
                return;
            }

            let savedExpense: Expense;

            try {
                const response = await fetch(
                    `${API_BASE}/api/expense/${expense.id}/next-cycle`,
                    {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${session.access_token}`,
                        },
                    }
                );

                if (!response.ok) {
                    throw new Error("Failed to move expense to its next cycle.");
                }

                savedExpense = await response.json();
            } catch (err) {
                console.error(err);
                window.alert(
                    `Could not move "${expense.description}" to its next cycle. Please try again.`
                );
                return;
            }

            setExpenses((previousExpenses) =>
                previousExpenses.map((currentExpense) =>
                    currentExpense.id === expense.id ? savedExpense : currentExpense
                )
            );
        },
        [session]
    );

    useEffect(() => {
        const controller = new AbortController();

        void fetchExpenses(controller.signal);

        return () => controller.abort();
    }, [fetchExpenses]);

    const refreshExpenses = useCallback(async () => {
        await fetchExpenses();
    }, [fetchExpenses]);

    // Swap in the saved expense; tab, category and totals are derived from it.
    // An edited due date or frequency can end the current period, so check.
    const handleExpenseUpdated = useCallback((updatedExpense: Expense) => {
        setExpenses((previousExpenses) =>
            previousExpenses.map((currentExpense) =>
                currentExpense.id === updatedExpense.id
                    ? updatedExpense
                    : currentExpense
            )
        );
    }, []);

    // Escape during a keyboard drag only cancels the drag. The drag library
    // may handle the key before or after the window's listener, so check both
    // the flag and whether it already handled the key.
    const ignoreEscape = useCallback(
        (event: KeyboardEvent) =>
            isDraggingCategoryRef.current || event.defaultPrevented,
        []
    );

    const { dateBounds, dateRangeError } = useDateRangeBounds(
        dateRange,
        customStartDate,
        customEndDate
    );

    // The same set of expenses drives both the summary total and the list.
    const filteredExpenses = useMemo(() => {
        if (dateRangeError) {
            return [];
        }

        const viewExpenses = expenses.filter(
            (expense) =>
                belongsToTab(expense, activeTab) &&
                (!selectedCreditCard || expense.creditCardId === selectedCreditCard.id)
        );

        if (!dateBounds) {
            return viewExpenses;
        }

        // A fixed expense's date is its paid date, so an unpaid one has none.
        // It goes by its due date instead, over the whole period ("Month" is
        // the entire month), since a bill due later this month is still owed
        // this month. Each expense is checked once, so none is listed twice.
        const dueDateBounds = getPeriodBounds(dateRange) ?? dateBounds;

        return viewExpenses.filter((expense) => {
            if (getExpenseType(expense) === "FIXED" && !expense.date) {
                // LocalDate arrives as YYYY-MM-DD, so string comparison is safe.
                const dueDate = expense.dueDate?.slice(0, 10);

                return (
                    dueDate !== undefined &&
                    dueDate >= dueDateBounds.startDate &&
                    dueDate <= dueDateBounds.endDate
                );
            }

            return filterExpensesByDateRange([expense], dateBounds).length > 0;
        });
    }, [expenses, activeTab, selectedCreditCard, dateRange, dateBounds, dateRangeError]);

    const tabTotal = useMemo(
        () => sumExpenseAmounts(filteredExpenses),
        [filteredExpenses]
    );

    return (
        <DetailsWindow ariaLabel="Expenses" onClose={onClose} ignoreEscape={ignoreEscape}>
            <div className="expense-details-divider" />

            <nav
                className="expense-details-tabs"
                aria-label="Expense types"
                role="tablist"
            >
                {tabs.map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        role="tab"
                        id={`expense-tab-${tab}`}
                        aria-selected={activeTab === tab}
                        aria-controls="expense-tab-panel"
                        className={`expense-details-tab ${
                            activeTab === tab ? "active" : ""
                        }`}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab}
                    </button>
                ))}
            </nav>

            <section
                id="expense-tab-panel"
                className="details-content"
                role="tabpanel"
                aria-labelledby={`expense-tab-${activeTab}`}
            >
                <DateRangeSummary
                    title={`Total ${
                        selectedCreditCard
                            ? selectedCreditCard.bankName
                            : activeTab.toLowerCase()
                    } expenses`}
                    amount={tabTotal}
                    hideAmount={loadingExpenses || Boolean(expenseError)}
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
                        {selectedCreditCard && (
                            <button
                                type="button"
                                className="expense-back-button"
                                aria-label="Back to credit cards"
                                onClick={() => setSelectedCreditCardId(null)}
                            >
                                ←
                            </button>
                        )}

                        <h3>
                            {isCreditCardList
                                ? "Credit cards"
                                : selectedCreditCard
                                    ? `${selectedCreditCard.bankName} expenses`
                                    : `${activeTab} expenses`}
                        </h3>
                    </div>

                    <div className="details-actions">
                        {isCreditCardList ? (
                            <button
                                type="button"
                                className="action-button"
                                onClick={() => setShowCreditCardForm(true)}
                            >
                                Add Credit Card
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    className="action-button"
                                    aria-label={`Add ${
                                        selectedCreditCard
                                            ? selectedCreditCard.bankName
                                            : activeTab.toLowerCase()
                                    } expense`}
                                    onClick={() => setShowExpenseForm(true)}
                                >
                                    Add Expense
                                </button>

                                <button
                                    type="button"
                                    className="action-button secondary"
                                    onClick={() => setShowCategoryForm(true)}
                                >
                                    Add Category
                                </button>
                            </>
                        )}
                    </div>

                    {showCreditCardForm && (
                        <div
                            className="form-backdrop"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setShowCreditCardForm(false);
                                }
                            }}
                        >
                            <div onMouseDown={(event) => event.stopPropagation()}>
                                <CreditCardForm
                                    onClose={() => setShowCreditCardForm(false)}
                                    onCreditCardSaved={handleCreditCardSaved}
                                />
                            </div>
                        </div>
                    )}

                    {creditCardToEdit && (
                        <div
                            className="form-backdrop"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setCreditCardToEdit(null);
                                }
                            }}
                        >
                            <div onMouseDown={(event) => event.stopPropagation()}>
                                <CreditCardForm
                                    key={creditCardToEdit.id}
                                    creditCard={creditCardToEdit}
                                    onClose={() => setCreditCardToEdit(null)}
                                    onCreditCardSaved={handleCreditCardSaved}
                                />
                            </div>
                        </div>
                    )}

                    {showCategoryForm && (
                        <div
                            className="form-backdrop"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setShowCategoryForm(false);
                                }
                            }}
                        >
                            <div onMouseDown={(event) => event.stopPropagation()}>
                                <CategoryForm
                                    existingCategories={categories}
                                    onClose={() => setShowCategoryForm(false)}
                                    onCategoryCreated={handleCategoryCreated}
                                />
                            </div>
                        </div>
                    )}

                    {categoryToEdit && (
                        <div
                            className="form-backdrop"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setCategoryToEdit(null);
                                }
                            }}
                        >
                            <div onMouseDown={(event) => event.stopPropagation()}>
                                <CategoryForm
                                    key={categoryToEdit.id}
                                    existingCategories={categories}
                                    category={categoryToEdit}
                                    onClose={() => setCategoryToEdit(null)}
                                    onCategoryUpdated={handleCategoryUpdated}
                                />
                            </div>
                        </div>
                    )}

                    {showExpenseForm && (
                        <div
                            className="form-backdrop"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setShowExpenseForm(false);
                                }
                            }}
                        >
                            <div onMouseDown={(event) => event.stopPropagation()}>
                                <ExpenseForm
                                    activeTab={activeTab}
                                    categories={orderedCategories}
                                    loadingCategories={loadingCategories}
                                    categoryError={categoryError}
                                    onCategoryCreated={handleCategoryCreated}
                                    creditCardId={selectedCreditCard?.id ?? null}
                                    defaultDueDate={selectedCreditCard?.dueDate ?? ""}
                                    onClose={() => setShowExpenseForm(false)}
                                    onExpenseCreated={refreshExpenses}
                                />
                            </div>
                        </div>
                    )}

                    {expenseToEdit && (
                        <div
                            className="form-backdrop"
                            onMouseDown={(event) => {
                                if (event.target === event.currentTarget) {
                                    setExpenseToEdit(null);
                                }
                            }}
                        >
                            <div onMouseDown={(event) => event.stopPropagation()}>
                                <ExpenseForm
                                    key={expenseToEdit.id}
                                    activeTab={activeTab}
                                    expense={expenseToEdit}
                                    categories={orderedCategories}
                                    loadingCategories={loadingCategories}
                                    categoryError={categoryError}
                                    onCategoryCreated={handleCategoryCreated}
                                    onClose={() => setExpenseToEdit(null)}
                                    onExpenseUpdated={handleExpenseUpdated}
                                />
                            </div>
                        </div>
                    )}
                </header>

                {isCreditCardList ? (
                    <CreditCardList
                        creditCards={creditCards}
                        loading={loadingCreditCards}
                        error={creditCardError}
                        onSelect={(creditCard) => setSelectedCreditCardId(creditCard.id)}
                        onEdit={setCreditCardToEdit}
                        onDelete={handleDeleteCreditCard}
                    />
                ) : loadingCategories || loadingExpenses ? (
                    <p className="details-message">
                        Loading expenses and categories...
                    </p>
                ) : categoryError ? (
                    <p className="details-error">
                        {categoryError}
                    </p>
                ) : expenseError ? (
                    <p className="details-error">
                        {expenseError}
                    </p>
                ) : categories.length === 0 ? (
                    <p className="details-message">
                        No categories found.
                    </p>
                ) : (
                    <DndContext
                        sensors={dragSensors}
                        collisionDetection={closestCenter}
                        accessibility={{ announcements: dragAnnouncements }}
                        onDragStart={handleCategoryDragStart}
                        onDragEnd={handleCategoryDragEnd}
                        onDragCancel={handleCategoryDragCancel}
                    >
                        <SortableContext
                            items={orderedCategories.map((category) => category.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            <div className="expense-category-list">
                                {orderedCategories.map((category) => {
                                    const categoryExpenses = filteredExpenses.filter(
                                        (expense) => expense.category?.id === category.id
                                    );

                                    return (
                                        <ExpenseCategorySection
                                            key={category.id}
                                            category={category}
                                            expenses={categoryExpenses}
                                            activeTab={activeTab}
                                            onPaidChange={handlePaidChange}
                                            onMoveToNextCycle={handleMoveToNextCycle}
                                            onExpenseDeleted={refreshExpenses}
                                            onEdit={setExpenseToEdit}
                                            onEditCategory={setCategoryToEdit}
                                            onDeleteCategory={handleDeleteCategory}
                                            isExpanded={expandedCategoryIds[expandedViewKey]?.has(category.id) ?? false}
                                            onToggleExpanded={toggleCategoryExpanded}
                                        />
                                    );
                                })}
                            </div>
                        </SortableContext>

                        {/* Follows the pointer while the section itself
                            stays in the list as the drop placeholder. */}
                        <DragOverlay>
                            {draggedCategory && (
                                <div
                                    className="expense-category-drag-preview"
                                    style={
                                        {
                                            "--category-color": getCategoryColor(draggedCategory),
                                        } as React.CSSProperties
                                    }
                                >
                                    <span className="expense-category-drag-handle" aria-hidden="true">
                                        ⠿
                                    </span>
                                    <span
                                        className="expense-category-color"
                                        aria-hidden="true"
                                    />
                                    {draggedCategory.name}
                                </div>
                            )}
                        </DragOverlay>
                    </DndContext>
                )}
            </section>
        </DetailsWindow>
    );
}

export default ExpenseDetailsWindow;
