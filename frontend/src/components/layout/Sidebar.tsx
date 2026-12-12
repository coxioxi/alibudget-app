import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserAuth } from "../../context/AuthContext";
import SettingsWindow from "../settings/SettingsWindow";
import "./Sidebar.css";

const COLLAPSED_KEY = "budget-app.sidebar-collapsed";
const EXPANDED_WIDTH = "240px";
const COLLAPSED_WIDTH = "64px";

function loadCollapsed(): boolean {
    try {
        return localStorage.getItem(COLLAPSED_KEY) === "true";
    } catch {
        return false;
    }
}

/**
 * The dashboard's left sidebar: who's signed in, Settings and Sign out.
 * Its width is published as --sidebar-width, which the dashboard cards add
 * to their left offset so the sidebar never covers them.
 */
function Sidebar() {
    const { session, signOut } = UserAuth();
    const navigate = useNavigate();

    const [isCollapsed, setIsCollapsed] = useState(loadCollapsed);
    const [showSettings, setShowSettings] = useState(false);

    const email = session?.user.email ?? "";
    const initial = email.charAt(0).toUpperCase() || "?";

    useEffect(() => {
        document.documentElement.style.setProperty(
            "--sidebar-width",
            isCollapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH
        );

        try {
            localStorage.setItem(COLLAPSED_KEY, String(isCollapsed));
        } catch {
            // Not saved; the sidebar still works for this visit.
        }
    }, [isCollapsed]);

    async function handleSignOut() {
        await signOut();
        navigate("/signin");
    }

    return (
        <>
            <aside
                className={`sidebar${isCollapsed ? " collapsed" : ""}`}
                aria-label="Account"
            >
                {/* The user on the left, the collapse button on the right;
                    stacked when collapsed. */}
                <div className="sidebar-header">
                    <div className="sidebar-user" title={email}>
                        <span className="sidebar-avatar" aria-hidden="true">
                            {initial}
                        </span>

                        <div className="sidebar-user-text">
                            <span className="sidebar-user-label">Signed in as</span>
                            <span className="sidebar-user-email">{email}</span>
                        </div>
                    </div>

                    <button
                        type="button"
                        className="sidebar-toggle"
                        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                        aria-expanded={!isCollapsed}
                        title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
                        onClick={() => setIsCollapsed((collapsed) => !collapsed)}
                    >
                        <span aria-hidden="true">{isCollapsed ? "»" : "«"}</span>
                    </button>
                </div>

                <nav className="sidebar-actions" aria-label="Account actions">
                    <button
                        type="button"
                        className="sidebar-action"
                        aria-label="Settings"
                        title="Settings"
                        onClick={() => setShowSettings(true)}
                    >
                        <svg className="sidebar-action-icon" viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="12" r="3" />
                            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
                        </svg>
                        <span className="sidebar-action-label">Settings</span>
                    </button>

                    <button
                        type="button"
                        className="sidebar-action sign-out"
                        aria-label="Sign out"
                        title="Sign out"
                        onClick={handleSignOut}
                    >
                        <svg className="sidebar-action-icon" viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <path d="M16 17l5-5-5-5" />
                            <path d="M21 12H9" />
                        </svg>
                        <span className="sidebar-action-label">Sign out</span>
                    </button>
                </nav>
            </aside>

            {showSettings && <SettingsWindow onClose={() => setShowSettings(false)} />}
        </>
    );
}

export default Sidebar;
