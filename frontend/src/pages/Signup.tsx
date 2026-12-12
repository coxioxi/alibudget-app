import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserAuth } from "../context/AuthContext";
import AuthLayout from "../components/auth/AuthLayout";
import PasswordField from "../components/auth/PasswordField";
import { MIN_PASSWORD_LENGTH } from "../components/auth/passwordRules";

// signUpNewUser returns either a message or Supabase's error object.
function getErrorMessage(error: unknown): string {
    if (typeof error === "string") {
        return error;
    }

    if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
        return error.message;
    }

    return "An error occurred while signing up.";
}

const Signup = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const { signUpNewUser } = UserAuth();
    const navigate = useNavigate();

    const passwordTooShort = password.length > 0 && password.length < MIN_PASSWORD_LENGTH;
    const passwordsDiffer = confirmPassword.length > 0 && confirmPassword !== password;

    const handleSignup = async () => {
        setError("");

        if (password.length < MIN_PASSWORD_LENGTH) {
            setError(`Your password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
            return;
        }

        setLoading(true);

        try {
            const result = await signUpNewUser(email, password, confirmPassword);

            if (result.success) {
                // The confirmation page shows which address the link went to.
                navigate("/verify-email", { state: { email } });
            } else {
                setError(getErrorMessage(result.error));
            }
        } catch {
            setError("An error occurred while signing up.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Create your account"
            subtitle="Start tracking your spending in a few minutes."
            footer={
                <>
                    Already have an account?{" "}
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
                    void handleSignup();
                }}
            >
                <div className="auth-field">
                    <label htmlFor="signup-email">Email</label>
                    <input
                        id="signup-email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        required
                    />
                </div>

                <PasswordField
                    id="signup-password"
                    label="Password"
                    value={password}
                    onChange={setPassword}
                    autoComplete="new-password"
                    hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
                    invalid={passwordTooShort}
                />

                <PasswordField
                    id="signup-confirm-password"
                    label="Confirm password"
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
                    {loading ? "Creating account..." : "Create account"}
                </button>
            </form>
        </AuthLayout>
    );
};

export default Signup;
