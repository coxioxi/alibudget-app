import {
    createContext,
    useCallback,
    useContext,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import {
    DEFAULT_SCHEME_ID,
    getColorScheme,
    TOKEN_PROPERTIES,
    type ColorTokens,
} from "./themes";

export type ThemeSettings = {
    schemeId: string;
    // Replaces the scheme's accent; null uses the scheme's own.
    accentColor: string | null;
};

const STORAGE_KEY = "budget-app.theme";
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

const DEFAULT_SETTINGS: ThemeSettings = {
    schemeId: DEFAULT_SCHEME_ID,
    accentColor: null,
};

/** The saved settings; anything missing or invalid falls back to the default. */
function loadSettings(): ThemeSettings {
    try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");

        return {
            schemeId: getColorScheme(String(stored?.schemeId)).id,
            accentColor: HEX_COLOR.test(stored?.accentColor) ? stored.accentColor : null,
        };
    } catch {
        return DEFAULT_SETTINGS;
    }
}

/** Writes the scheme's colors onto <html>, where every style reads them. */
function applyTheme(settings: ThemeSettings) {
    const scheme = getColorScheme(settings.schemeId);
    const root = document.documentElement;

    for (const [token, property] of Object.entries(TOKEN_PROPERTIES)) {
        root.style.setProperty(property, scheme.colors[token as keyof ColorTokens]);
    }

    if (settings.accentColor) {
        root.style.setProperty(TOKEN_PROPERTIES.accent, settings.accentColor);
    }

    root.style.colorScheme = scheme.mode;
}

// Applied before the first render, so the page never flashes the Light scheme.
const initialSettings = loadSettings();
applyTheme(initialSettings);

type ThemeContextType = {
    // What's saved; what the page shows can differ while previewing.
    saved: ThemeSettings;
    preview: (settings: ThemeSettings) => void;
    save: (settings: ThemeSettings) => void;
    // Puts the page back to the saved settings.
    revert: () => void;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [saved, setSaved] = useState<ThemeSettings>(initialSettings);

    const preview = useCallback((settings: ThemeSettings) => applyTheme(settings), []);

    const save = useCallback((settings: ThemeSettings) => {
        applyTheme(settings);
        setSaved(settings);

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
        } catch {
            // Storage can be full or blocked; the scheme still applies until reload.
        }
    }, []);

    const revert = useCallback(() => applyTheme(saved), [saved]);

    const value = useMemo(
        () => ({ saved, preview, save, revert }),
        [saved, preview, save, revert]
    );

    return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextType {
    const context = useContext(ThemeContext);

    if (!context) {
        throw new Error("useTheme must be used inside ThemeProvider.");
    }

    return context;
}
