import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserAuth } from "../context/AuthContext";
import { initialUrlHash, supabase } from "../supabaseClient";
import AuthLayout from "../components/auth/AuthLayout";
import PasswordField from "../components/auth/PasswordField";
import { AlertIcon, CheckIcon, KeyIcon } from "../components/auth/icons";
import { MIN_PASSWORD_LENGTH } from "../components/auth/passwordRules";

type Status = "checking" | "ready" | "invalid" | "done";

// How long the "Password updated" screen shows before the dashboard opens.
const REDIRECT_DELAY_MS = 2500;

/** The error a reset link came back with, e.g. when it was already used or expired. */
function getLinkError(): string | null {
    const params = new URLSearchParams(initialUrlHash.replace(/^#/, ""));

    if (!params.get("error")) {
        return null;
    }

    return params.get("error_description")?.replace(/\+/g, " ") || "This reset link can't be used.";
}

/**
 * Opened from the password reset email. Supabase signs the user in with a
 * one-time recovery session from the link; here they choose a new password.
 */
const ResetPassword = () => {
    const [linkError] = useState(getLinkError);
    const [status, setStatus] = useState<Status>(linkError ? "invalid" : "checking");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const { updatePassword } = UserAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (linkError) {
            return;
        }

        let active = true;

        // The recovery event can arrive after this page mounts...
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
            if (active && session && (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN")) {
                setStatus("ready");
            }
        });

        // ...or have happened already. getSession waits until the client has
        // finished reading the link, so no session here means it didn't work.
        void supabase.auth.getSession().then(({ data: { session } }) => {
            if (active) {
                setStatus((current) => (current === "checking" ? (session ? "ready" : "invalid") : current));
            }
        });

        return () => {
            active = false;
            subscription.unsubscribe();
        };
    }, [linkError]);

    // After a successful change, continue to the dashboard (already signed in).
    useEffect(() => {
        if (status !== "done") {
            return;
        }

        const timer = window.setTimeout(() => navigate("/dashboard"), REDIRECT_DELAY_MS);
        return () => window.clearTimeout(timer);
    }, [status, navigate]);

    const passwordTooShort = password.length > 0 && password.length < MIN_PASSWORD_LENGTH;
    const passwordsDiffer = confirmPassword.length > 0 && confirmPassword !== password;

    const handleSubmit = async () => {
        setError("");

        if (password.length < MIN_PASSWORD_LENGTH) {
            setError(`Your password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords don't match.");
            return;
        }

        setLoading(true);
        const result = await updatePassword(password);
        setLoading(false);

        if (result.success) {
            setStatus("done");
        } else {
            setError(result.error || "Could not update your password. Please try again.");
        }
    };

    if (status === "checking") {
        return (
            <AuthLayout title="Checking your link" icon={<KeyIcon />}>
                <p className="auth-checking" role="status">
                    <span className="auth-spinner auth-spinner-muted" aria-hidden="true" />
                    One moment...
                </p>
            </AuthLayout>
        );
    }

    if (status === "invalid") {
        return (
            <AuthLayout
                title="This link can't be used"
                icon={<AlertIcon />}
                subtitle={linkError ?? "The reset link is invalid or has expired."}
            >
                <p className="auth-note auth-note-left">
                    Reset links only work once and expire after a while. Request a new one to try
                    again.
                </p>

                <div className="auth-actions">
                    <Link to="/forgot-password" className="auth-submit">
                        Send a new link
                    </Link>
                    <Link to="/signin" className="auth-secondary-button">
                        Back to sign in
                    </Link>
                </div>
            </AuthLayout>
        );
    }

    if (status === "done") {
        return (
            <AuthLayout
                title="Password updated"
                icon={<CheckIcon />}
                subtitle="You're signed in with your new password. Taking you to your dashboard..."
            >
                <Link to="/dashboard" className="auth-submit">
                    Go to dashboard
                </Link>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Choose a new password"
            icon={<KeyIcon />}
            subtitle="Pick something you haven't used here before."
        >
            <form
                className="auth-form"
                onSubmit={(event) => {
                    event.preventDefault();
                    void handleSubmit();
                }}
            >
                <PasswordField
                    id="reset-password"
                    label="New password"
                    value={password}
                    onChange={setPassword}
                    autoComplete="new-password"
                    hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
                    invalid={passwordTooShort}
                />

                <PasswordField
                    id="reset-confirm-password"
                    label="Confirm new password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    autoComplete="new-password"
                    hint={passwordsDiffer ? "Passwords don't match." : undefined}
                    invalid={passwordsDiffer}
                />

                {error && (
                    <p className="auth-error" role="alert">
                        {error}
                    </p>
                )}

                <button className="auth-submit" type="submit" disabled={loading}>
                    {loading && <span className="auth-spinner" aria-hidden="true" />}
                    {loading ? "Updating..." : "Update password"}
                </button>
            </form>
        </AuthLayout>
    );
};

export default ResetPassword;
