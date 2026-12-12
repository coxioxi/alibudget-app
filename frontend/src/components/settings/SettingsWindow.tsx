import { useCallback, useState } from "react";
import DetailsWindow from "../shared/DetailsWindow";
import { useTheme, type ThemeSettings } from "../../theme/ThemeContext";
import { COLOR_SCHEMES, getColorScheme } from "../../theme/themes";
import "./SettingsWindow.css";

interface SettingsWindowProps {
    onClose: () => void;
}

/**
 * Color scheme settings. Every choice is previewed on the whole page right
 * away; Save keeps it, and Cancel, Escape or a backdrop click put the saved
 * scheme back.
 */
function SettingsWindow({ onClose }: SettingsWindowProps) {
    const { saved, preview, save, revert } = useTheme();
    const [draft, setDraft] = useState<ThemeSettings>(saved);

    const scheme = getColorScheme(draft.schemeId);
    const accent = draft.accentColor ?? scheme.colors.accent;
    const hasChanges =
        draft.schemeId !== saved.schemeId || draft.accentColor !== saved.accentColor;

    function update(settings: ThemeSettings) {
        setDraft(settings);
        preview(settings);
    }

    const handleCancel = useCallback(() => {
        revert();
        onClose();
    }, [revert, onClose]);

    function handleSave() {
        save(draft);
        onClose();
    }

    return (
        <DetailsWindow ariaLabel="Settings" onClose={handleCancel} className="settings-overlay">
            <div className="details-content settings-content">
                <h2 className="settings-title">Settings</h2>

                <section className="settings-section" aria-labelledby="settings-scheme-heading">
                    <h3 id="settings-scheme-heading">Color scheme</h3>
                    <p className="settings-hint">
                        The page changes as you choose, so you can see how it looks before saving.
                    </p>

                    <div className="settings-schemes" role="radiogroup" aria-labelledby="settings-scheme-heading">
                        {COLOR_SCHEMES.map((option) => {
                            const isSelected = option.id === draft.schemeId;
                            const { page, surface, text, textMuted, border } = option.colors;
                            // The custom accent shows on every option, as it would apply.
                            const optionAccent = draft.accentColor ?? option.colors.accent;

                            return (
                                <button
                                    key={option.id}
                                    type="button"
                                    role="radio"
                                    aria-checked={isSelected}
                                    className={`settings-scheme${isSelected ? " selected" : ""}`}
                                    onClick={() => update({ ...draft, schemeId: option.id })}
                                >
                                    {/* A small picture of the scheme: page, a card, text and accent. */}
                                    <span
                                        className="settings-scheme-preview"
                                        style={{ background: page, borderColor: border }}
                                        aria-hidden="true"
                                    >
                                        <span
                                            className="settings-scheme-card"
                                            style={{ background: surface, borderColor: border }}
                                        >
                                            <span style={{ background: text }} />
                                            <span style={{ background: textMuted }} />
                                            <span
                                                className="settings-scheme-accent"
                                                style={{ background: optionAccent }}
                                            />
                                        </span>
                                    </span>

                                    <span className="settings-scheme-name">{option.name}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section className="settings-section" aria-labelledby="settings-accent-heading">
                    <h3 id="settings-accent-heading">Accent color</h3>
                    <p className="settings-hint">
                        Used for buttons, tabs, links and highlights.
                    </p>

                    <div className="settings-accent-row">
                        <input
                            id="settings-accent"
                            type="color"
                            className="settings-accent-input"
                            aria-labelledby="settings-accent-heading"
                            value={accent}
                            onChange={(event) =>
                                update({ ...draft, accentColor: event.target.value })
                            }
                        />

                        <span className="settings-accent-value">
                            {draft.accentColor ? accent : `${scheme.name} default`}
                        </span>

                        <button
                            type="button"
                            className="action-button secondary"
                            disabled={!draft.accentColor}
                            onClick={() => update({ ...draft, accentColor: null })}
                        >
                            Use scheme's accent
                        </button>
                    </div>
                </section>

                <footer className="settings-footer">
                    <button type="button" className="action-button secondary" onClick={handleCancel}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        className="action-button"
                        disabled={!hasChanges}
                        onClick={handleSave}
                    >
                        Save
                    </button>
                </footer>
            </div>
        </DetailsWindow>
    );
}

export default SettingsWindow;
