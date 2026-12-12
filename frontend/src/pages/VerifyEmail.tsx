import { Link, useLocation } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import { MailIcon } from "../components/auth/icons";

const VerifyEmail = () => {
    // Sign up passes the address along; opened directly, there's none.
    const location = useLocation();
    const email: string | undefined =
        typeof location.state?.email === "string" ? location.state.email : undefined;

    return (
        <AuthLayout
            title="Check your email"
            icon={<MailIcon />}
            subtitle={
                email ? (
                    <>
                        We sent a confirmation link to <strong>{email}</strong>.
                    </>
                ) : (
                    "We sent a confirmation link to your email address."
                )
            }
        >
            <ol className="auth-steps">
                <li>Open the email from Budget App.</li>
                <li>Click the confirmation link to verify your account.</li>
                <li>You'll be taken to your dashboard, signed in.</li>
            </ol>

            <Link to="/signin" className="auth-secondary-button">
                Back to sign in
            </Link>

            <p className="auth-note">
                Can't find it? Check your spam or junk folder.
            </p>
        </AuthLayout>
    );
};

export default VerifyEmail;
