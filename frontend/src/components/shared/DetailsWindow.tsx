import { useEffect, type ReactNode } from "react";
import "./details-window.css";

interface DetailsWindowProps {
    ariaLabel: string;
    onClose: () => void;
    children: ReactNode;
    // Return true to leave Escape alone, e.g. while it cancels a drag.
    ignoreEscape?: (event: KeyboardEvent) => boolean;
    // Extra class on the backdrop, for windows that size or place themselves differently.
    className?: string;
}

/**
 * The large pop-up window a dashboard card opens. Clicking the backdrop or
 * pressing Escape closes it; the content scrolls inside a fixed height.
 */
function DetailsWindow({ ariaLabel, onClose, children, ignoreEscape, className }: DetailsWindowProps) {
    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && !ignoreEscape?.(event)) {
                onClose();
            }
        }

        window.addEventListener("keydown", handleKeyDown);

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [onClose, ignoreEscape]);

    return (
        <div
            className={className ? `details-overlay ${className}` : "details-overlay"}
            onMouseDown={(event) => {
                // Only clicks directly on the backdrop close the window.
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <section
                className="details-window"
                role="dialog"
                aria-modal="true"
                aria-label={ariaLabel}
            >
                {children}
            </section>
        </div>
    );
}

export default DetailsWindow;
