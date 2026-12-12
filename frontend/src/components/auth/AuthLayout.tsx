import type { ReactNode } from "react";
import "./auth.css";

interface AuthLayoutProps {
    title: string;
    subtitle?: ReactNode;
    // Shown above the title.
    icon?: ReactNode;
    children: ReactNode;
    // Under the card, e.g. "Don't have an account? Sign up".
    footer?: ReactNode;
}

const HIGHLIGHTS = [
    "Track fixed, everyday and credit card spending",
    "Set budgets and watch your progress",
    "See income and expenses side by side",
];

/**
 * The frame shared by the sign in, sign up and email confirmation pages: a
 * brand panel beside the form card on wide screens, just the card on narrow
 * ones. Colors come from the theme tokens, so these pages follow the color
 * scheme chosen in Settings (saved in this browser).
 */
function AuthLayout({ title, subtitle, icon, children, footer }: AuthLayoutProps) {
    return (
        <div className="auth-page">
            <aside className="auth-brand" aria-hidden="true">
                <div className="auth-brand-logo">
                    <span className="auth-logo-mark">$</span>
                    <span>Budget App</span>
                </div>

                <div className="auth-brand-body">
                    <p className="auth-brand-heading">Know where every dollar goes.</p>

                    <ul className="auth-brand-list">
                        {HIGHLIGHTS.map((highlight) => (
                            <li key={highlight}>
                                <span className="auth-check">✓</span>
                                {highlight}
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Decorative shapes. */}
                <span className="auth-shape auth-shape-one" />
                <span className="auth-shape auth-shape-two" />
            </aside>

            <main className="auth-main">
                <div className="auth-mobile-logo">
                    <span className="auth-logo-mark">$</span>
                    <span>Budget App</span>
                </div>

                <section className="auth-card" aria-labelledby="auth-title">
                    <header className="auth-card-header">
                        {icon && (
                            <div className="auth-icon" aria-hidden="true">
                                {icon}
                            </div>
                        )}
                        <h1 id="auth-title">{title}</h1>
                        {subtitle && <p className="auth-subtitle">{subtitle}</p>}
                    </header>

                    {children}
                </section>

                {footer && <p className="auth-footer">{footer}</p>}
            </main>
        </div>
    );
}

export default AuthLayout;
