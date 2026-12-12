import type { Category, HexColor } from "../types/category";

export const DEFAULT_CATEGORY_COLOR: HexColor = "#2563eb";
export const FALLBACK_CATEGORY_COLOR: HexColor = "#9ca3af";

function toHexChannel(value: number): string {
    return Math.min(255, Math.max(0, Math.round(value)))
        .toString(16)
        .padStart(2, "0");
}

/**
 * Returns the category's saved color as "#rrggbb", or a neutral gray when it
 * has none. Accepts both a hex string and the backend's serialized
 * java.awt.Color object ({ red, green, blue, ... }).
 */
export function getCategoryColor(category: Category): HexColor {
    const color = category.color;

    if (typeof color === "string") {
        return /^#[0-9a-f]{6}$/i.test(color) ? color : FALLBACK_CATEGORY_COLOR;
    }

    if (
        color &&
        typeof color.red === "number" &&
        typeof color.green === "number" &&
        typeof color.blue === "number"
    ) {
        return `#${toHexChannel(color.red)}${toHexChannel(color.green)}${toHexChannel(color.blue)}`;
    }

    return FALLBACK_CATEGORY_COLOR;
}
