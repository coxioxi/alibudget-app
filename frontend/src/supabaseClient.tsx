import {createClient} from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

/**
 * The address hash the app was opened with, saved before the client below
 * reads it and clears it. Email links (password reset, confirmation) put
 * their result there: "#access_token=…&type=recovery" or "#error=…".
 */
export const initialUrlHash = window.location.hash;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
