import { useEffect, useRef, useState } from "react";

// Fired when any action menu opens, so the others close.
const ACTION_MENU_OPEN_EVENT = "expense-menu-open";

/**
 * State and dismissal behavior for a three-dots action menu: closes on an
 * outside click, on Escape, or when another action menu opens.
 */
export function useActionMenu() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isMenuOpen) {
            return;
        }

        function handleOutsideClick(event: MouseEvent) {
            if (
                menuRef.current &&
                event.target instanceof Node &&
                !menuRef.current.contains(event.target)
            ) {
                setIsMenuOpen(false);
            }
        }

        function handleEscape(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setIsMenuOpen(false);
            }
        }

        function handleOtherMenuOpen() {
            setIsMenuOpen(false);
        }

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);
        document.addEventListener(
            ACTION_MENU_OPEN_EVENT,
            handleOtherMenuOpen
        );

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
            document.removeEventListener(
                ACTION_MENU_OPEN_EVENT,
                handleOtherMenuOpen
            );
        };
    }, [isMenuOpen]);

    function toggleMenu() {
        if (isMenuOpen) {
            setIsMenuOpen(false);
        } else {
            document.dispatchEvent(new Event(ACTION_MENU_OPEN_EVENT));
            setIsMenuOpen(true);
        }
    }

    function closeMenu() {
        setIsMenuOpen(false);
    }

    return { isMenuOpen, menuRef, toggleMenu, closeMenu };
}
