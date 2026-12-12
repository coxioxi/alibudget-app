/**
 * Where the backend API lives, from VITE_API_BASE (set it in .env locally
 * and in the hosting provider's environment settings when deployed). Vite
 * bakes it in at build time, so a change needs a rebuild.
 *
 * Falls back to the local backend, and drops a trailing slash so paths can
 * always start with "/api/...".
 */
export const API_BASE: string = (
    import.meta.env.VITE_API_BASE || "http://localhost:8080"
).replace(/\/+$/, "");
