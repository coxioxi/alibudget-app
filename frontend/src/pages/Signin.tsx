import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserAuth } from "../context/AuthContext";
import AuthLayout from "../components/auth/AuthLayout";
import PasswordField from "../components/auth/PasswordField";

const Signin = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const { signInUser } = UserAuth();
    const navigate = useNavigate();

    const handleSignin = async () => {
        setLoading(true);
        setError("");

        try {
            const result = await signInUser({ email, password });

            if (result.success) {
                navigate("/dashboard");
            } else {
                setError(result.error || "An error occurred while signing in.");
            }
        } catch {
            setError("An error occurred while signing in.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AuthLayout
            title="Welcome back"
            subtitle="Sign in to see your budget."
            footer={
                <>
                    Don't have an account?{" "}
                    <Link to="/signup" className="auth-link">
                        Sign up
                    </Link>
                </>
            }
        >
            <form
                className="auth-form"
                onSubmit={(event) => {
                    event.preventDefault();
                    void handleSignin();
                }}
            >
                <div className="auth-field">
                    <label htmlFor="signin-email">Email</label>
                    <input
                        id="signin-email"
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="you@example.com"
                        autoComplete="email"
                        required
                    />
                </div>

                <PasswordField
                    id="signin-password"
                    label="Password"
                    labelAction={
                        <Link
                            to="/forgot-password"
                            state={{ email }}
                            className="auth-link auth-link-small"
                        >
                            Forgot password?
                        </Link>
                    }
                    value={password}
                    onChange={setPassword}
                    autoComplete="current-password"
                />

                {error && (
                    <p className="auth-error" role="alert">
                        {error}
                    </p>
                )}

                <button className="auth-submit" type="submit" disabled={loading}>
                    {loading && <span className="auth-spinner" aria-hidden="true" />}
                    {loading ? "Signing in..." : "Sign in"}
                </button>
            </form>
        </AuthLayout>
    );
};

export default Signin;
