import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { UserAuth } from "../context/AuthContext";
import AuthLayout from "../components/auth/AuthLayout";
import { MailIcon } from "../components/auth/icons";

// Supabase limits how often reset emails can be sent.
const RESEND_WAIT_SECONDS = 60;

const ForgotPassword = () => {
    // Sign in passes along whatever email was typed there.
    const location = useLocation();
    const initialEmail: string =
        typeof location.state?.email === "string" ? location.state.email : "";

    const [email, setEmail] = useState(initialEmail);
    const [sentTo, setSentTo] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [resendIn, setResendIn] = useState(0);

    const { requestPasswordReset } = UserAuth();

    // Counts down until "Send again" can be used.
    useEffect(() => {
        if (resendIn <= 0) {
            return;
        }

        const timer = window.setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
        return () => window.clearTimeout(timer);
    }, [resendIn]);

    const sendLink = async (address: string) => {
        setLoading(true);
        setError("");

        const result = await requestPasswordReset(address.trim());

        setLoading(false);

        if (result.success) {
            setSentTo(address.trim());
            setResendIn(RESEND_WAIT_SECONDS);
        } else {
            setError(result.error || "Could not send the reset email. Please try again.");
        }
    };

    if (sentTo) {
        return (
            <AuthLayout
                title="Check your email"
                icon={<MailIcon />}
                subtitle={
                    <>
                        If an account exists for <strong>{sentTo}</strong>, we sent it a link to
                        choose a new password.
                    </>
                }
            >
                <ol className="auth-steps">
                    <li>Open the email from Budget App.</li>
                    <li>Click the reset link. It only works once and expires after a while.</li>
                    <li>Choose your new password.</li>
                </ol>

                {error && (
                    <p className="auth-error" role="alert">
                        {error}
                    </p>
                )}

                <div className="auth-actions">
                    <button
                        type="button"
                        className="auth-secondary-button"
                        disabled={loading || resendIn > 0}
                        onClick={() => void sendLink(sentTo)}
                    >
                        {loading
                            ? "Sending..."
                            : resendIn > 0
                                ? `Send again in ${resendIn}s`
                                : "Send again"}
                    </button>

                    <Link to="/signin" className="auth-submit">
                        Back to sign in
                    </Link>
                </div>

                <p className="auth-note">Can't find it? Check your spam or junk folder.</p>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout
            title="Reset your password"
            subtitle="Enter the email you signed up with and we'll send you a link to choose a new password."
            footer={
                <>
                    Remembered it?{" "}
                    <Link to="/signin" className="auth-link">
                        Sign in
                    </Link>
                </>
            }
        >
            <form
                className="auth-form"
                onSubmit={(event) => {
                    event.preventDefault();
                    void sendLink(email);
                }}
            >
                <div className="auth-field">
                    <label htmlFor="forgot-email">Email</label>
                    <input
                        id="forgot-email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        autoFocus
                        required
                    />
                </div>

                {error && (
                    <p className="auth-error" role="alert">
                        {error}
                    </p>
                )}

                <button className="auth-submit" type="submit" disabled={loading}>
                    {loading && <span className="auth-spinner" aria-hidden="true" />}
                    {loading ? "Sending..." : "Send reset link"}
                </button>
            </form>
        </AuthLayout>
    );
};

export default ForgotPassword;
