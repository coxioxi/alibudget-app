/** Icons for AuthLayout's icon slot; sized and colored by .auth-icon. */

export function MailIcon() {
    return (
        <svg viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M3 7l9 6 9-6" />
        </svg>
    );
}

export function KeyIcon() {
    return (
        <svg viewBox="0 0 24 24">
            <circle cx="8" cy="15" r="4" />
            <path d="M10.8 12.2L20 3" />
            <path d="M16 7l3 3" />
            <path d="M18 5l2 2" />
        </svg>
    );
}

export function CheckIcon() {
    return (
        <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="M8 12.5l2.5 2.5L16 9.5" />
        </svg>
    );
}

export function AlertIcon() {
    return (
        <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5" />
            <path d="M12 16.5h.01" />
        </svg>
    );
}
