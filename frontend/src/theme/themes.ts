/** The base colors a scheme sets; the soft and hover tokens are mixed from them (theme.css). */
export type ColorTokens = {
    page: string;
    surface: string;
    surfaceSubtle: string;
    surfaceMuted: string;
    border: string;
    borderStrong: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    accent: string;
    onAccent: string;
    danger: string;
    dangerStrong: string;
    success: string;
};

export type ColorScheme = {
    id: string;
    name: string;
    // Native controls (date pickers, dropdowns, scrollbars) follow this.
    mode: "light" | "dark";
    colors: ColorTokens;
};

/** The CSS custom property each token is written to. */
export const TOKEN_PROPERTIES: Record<keyof ColorTokens, string> = {
    page: "--color-page",
    surface: "--color-surface",
    surfaceSubtle: "--color-surface-subtle",
    surfaceMuted: "--color-surface-muted",
    border: "--color-border",
    borderStrong: "--color-border-strong",
    text: "--color-text",
    textSecondary: "--color-text-secondary",
    textMuted: "--color-text-muted",
    accent: "--color-accent",
    onAccent: "--color-on-accent",
    danger: "--color-danger",
    dangerStrong: "--color-danger-strong",
    success: "--color-success",
};

export const COLOR_SCHEMES: ColorScheme[] = [
    {
        id: "light",
        name: "Light",
        mode: "light",
        colors: {
            page: "#f3f4f6",
            surface: "#ffffff",
            surfaceSubtle: "#f9fafb",
            surfaceMuted: "#f3f4f6",
            border: "#e5e7eb",
            borderStrong: "#d1d5db",
            text: "#111827",
            textSecondary: "#374151",
            textMuted: "#6b7280",
            accent: "#2563eb",
            onAccent: "#ffffff",
            danger: "#dc2626",
            dangerStrong: "#b91c1c",
            success: "#15803d",
        },
    },
    {
        id: "dark",
        name: "Dark",
        mode: "dark",
        colors: {
            page: "#0b0f17",
            surface: "#161b26",
            surfaceSubtle: "#1b2130",
            surfaceMuted: "#232a3a",
            border: "#2a3242",
            borderStrong: "#3a4457",
            text: "#f3f4f6",
            textSecondary: "#d1d5db",
            textMuted: "#9ca3af",
            accent: "#60a5fa",
            onAccent: "#0b1220",
            danger: "#f87171",
            dangerStrong: "#fca5a5",
            success: "#4ade80",
        },
    },
    {
        id: "ocean",
        name: "Ocean",
        mode: "light",
        colors: {
            page: "#e6f2f8",
            surface: "#ffffff",
            surfaceSubtle: "#f3f9fc",
            surfaceMuted: "#e3eff6",
            border: "#cfe2ec",
            borderStrong: "#a9c9da",
            text: "#0c2a3a",
            textSecondary: "#24475a",
            textMuted: "#557789",
            accent: "#0e7490",
            onAccent: "#ffffff",
            danger: "#dc2626",
            dangerStrong: "#b91c1c",
            success: "#047857",
        },
    },
    {
        id: "forest",
        name: "Forest",
        mode: "dark",
        colors: {
            page: "#0f1a14",
            surface: "#17251d",
            surfaceSubtle: "#1c2c23",
            surfaceMuted: "#23362b",
            border: "#2c4236",
            borderStrong: "#3d5847",
            text: "#ecf5ee",
            textSecondary: "#c9dccd",
            textMuted: "#93ab9a",
            accent: "#4ade80",
            onAccent: "#0b1a10",
            danger: "#f87171",
            dangerStrong: "#fca5a5",
            success: "#86efac",
        },
    },
    {
        id: "sunset",
        name: "Sunset",
        mode: "light",
        colors: {
            page: "#fbeee4",
            surface: "#fffaf6",
            surfaceSubtle: "#fdf3ec",
            surfaceMuted: "#f8e7db",
            border: "#efd6c4",
            borderStrong: "#e2bea4",
            text: "#3b1d12",
            textSecondary: "#5c3424",
            textMuted: "#8a6252",
            accent: "#ea580c",
            onAccent: "#ffffff",
            danger: "#be123c",
            dangerStrong: "#9f1239",
            success: "#15803d",
        },
    },
    {
        id: "lavender",
        name: "Lavender",
        mode: "light",
        colors: {
            page: "#f1eefb",
            surface: "#ffffff",
            surfaceSubtle: "#f8f6fe",
            surfaceMuted: "#efebfa",
            border: "#e2dcf5",
            borderStrong: "#cbc1ec",
            text: "#1e1538",
            textSecondary: "#3b2f5e",
            textMuted: "#6c6190",
            accent: "#7c3aed",
            onAccent: "#ffffff",
            danger: "#dc2626",
            dangerStrong: "#b91c1c",
            success: "#15803d",
        },
    },
];

export const DEFAULT_SCHEME_ID = "light";

export function getColorScheme(id: string): ColorScheme {
    return COLOR_SCHEMES.find((scheme) => scheme.id === id) ?? COLOR_SCHEMES[0];
}
