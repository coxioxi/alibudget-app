import { useState, type ReactNode } from "react";

interface PasswordFieldProps {
    id: string;
    label: string;
    // Shown at the right of the label, e.g. a "Forgot password?" link.
    labelAction?: ReactNode;
    value: string;
    onChange: (value: string) => void;
    autoComplete: "current-password" | "new-password";
    hint?: string;
    invalid?: boolean;
}

/** A password input with a Show/Hide button. */
function PasswordField({ id, label, labelAction, value, onChange, autoComplete, hint, invalid }: PasswordFieldProps) {
    const [isVisible, setIsVisible] = useState(false);
    const hintId = hint ? `${id}-hint` : undefined;

    return (
        <div className="auth-field">
            {labelAction ? (
                <div className="auth-label-row">
                    <label htmlFor={id}>{label}</label>
                    {labelAction}
                </div>
            ) : (
                <label htmlFor={id}>{label}</label>
            )}

            <div className="auth-password">
                <input
                    id={id}
                    type={isVisible ? "text" : "password"}
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    autoComplete={autoComplete}
                    aria-describedby={hintId}
                    aria-invalid={invalid || undefined}
                    required
                />

                <button
                    type="button"
                    className="auth-password-toggle"
                    aria-label={isVisible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
                    aria-pressed={isVisible}
                    onClick={() => setIsVisible((visible) => !visible)}
                >
                    {isVisible ? "Hide" : "Show"}
                </button>
            </div>

            {hint && (
                <p id={hintId} className={`auth-hint${invalid ? " invalid" : ""}`}>
                    {hint}
                </p>
            )}
        </div>
    );
}

export default PasswordField;
