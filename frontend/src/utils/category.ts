import type { Category } from "../types/category";
import type { ExpenseTab } from "../types/expense";

/**
 * The "Undefined" category is created automatically for every user (see
 * Dashboard.tsx), so it can't be edited or deleted.
 */
export function isUndefinedCategory(category: Category): boolean {
    return category.name.toLowerCase() === "undefined";
}

type CategoryOrderField = "fixedDisplayOrder" | "nonFixedDisplayOrder";

/**
 * Which saved order a tab uses. Credit Card has no order of its own yet, so
 * it shares the Non-Fixed one (the backend saves it there too).
 */
export function getCategoryOrderField(tab: ExpenseTab): CategoryOrderField {
    return tab === "Fixed" ? "fixedDisplayOrder" : "nonFixedDisplayOrder";
}

/**
 * Categories in the tab's saved order. Categories without a position (made
 * before ordering existed) come last, by name, like the backend used to sort.
 */
export function sortCategoriesForTab(
    categories: Category[],
    tab: ExpenseTab
): Category[] {
    const field = getCategoryOrderField(tab);

    return [...categories].sort((a, b) => {
        const aOrder = a[field];
        const bOrder = b[field];

        if (aOrder != null && bOrder != null && aOrder !== bOrder) {
            return aOrder - bOrder;
        }

        if (aOrder != null && bOrder == null) {
            return -1;
        }

        if (aOrder == null && bOrder != null) {
            return 1;
        }

        return a.name.localeCompare(b.name);
    });
}

/**
 * Categories in a saved id order (a credit card's own order). Categories not
 * in the list, such as ones created after the last reorder, follow in
 * `fallback` order; ids of deleted categories are ignored.
 */
export function sortCategoriesByIds(
    categories: Category[],
    orderedIds: string[] | null,
    fallback: Category[]
): Category[] {
    const byId = new Map(categories.map((category) => [category.id, category]));
    const ordered = (orderedIds ?? [])
        .map((id) => byId.get(id))
        .filter((category): category is Category => category !== undefined);
    const placed = new Set(ordered.map((category) => category.id));

    return [...ordered, ...fallback.filter((category) => !placed.has(category.id))];
}
