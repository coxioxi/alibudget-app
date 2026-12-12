import { createContext, useContext, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../supabaseClient";
import { useEffect } from "react";

type AuthContextType = {
    session: Session | null;

    signUpNewUser: (
        email: string,
        password: string,
        passwordConfirm: string
    ) => Promise<{
        success: boolean;
        data?: any;
        error?: any;
    }>;

    signInUser: ({
        email,
        password,
    }: {
        email: string;
        password: string;
    }) => Promise<{
        success: boolean;
        data?: any;
        error?: string;
    }>;

    signOut: () => Promise<void>;

    // Emails a password reset link that opens /reset-password.
    requestPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;

    // Sets a new password for the signed-in user (after following the link).
    updatePassword: (password: string) => Promise<{ success: boolean; error?: string }>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthContextProvider = ({ children }: { children: ReactNode }) => {
    const [session, setSession] = useState<Session | null>(null);

    // Sign up
    const signUpNewUser = async (email: string, password: string, passwordConfirm: string) => {
        if (password !== passwordConfirm) {
            return { success: false, error: "Passwords do not match." };
        }

        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                // Back to the site the user signed up on (localhost while
                // developing, the live address once deployed). Supabase only
                // allows addresses listed under Auth > URL Configuration.
                emailRedirectTo: `${window.location.origin}/dashboard`,
            },
        });

        if (error) {
            console.error("Error signing up:", error);
            return { success: false, error };
        }

        return { success: true, data };
    };

    // Sign in
    const signInUser = async ({ email, password, }: {email: string; password: string; }) => {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                console.error("Error signing in:", error);
                return {
                    success: false,
                    error: error.message,
                };
            }

            console.log("Sign-in successful:", data);

            return {
                success: true,
                data,
            };
        } catch (error) {
            console.error("Error signing in:", error);

            return {
                success: false,
                error: "An unexpected error occurred.",
            };
        }
    };
    
    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
        });

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    // Sign out 
    const signOut = async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
            console.error("Error signing out:", error);
        }
    };

    // Password reset
    const requestPasswordReset = async (email: string) => {
        try {
            const { error } = await supabase.auth.resetPasswordForEmail(email, {
                // Like the sign-up link: back to this site, which must be listed
                // under Auth > URL Configuration in Supabase.
                redirectTo: `${window.location.origin}/reset-password`,
            });

            if (error) {
                console.error("Error requesting a password reset:", error);
                return { success: false, error: error.message };
            }

            return { success: true };
        } catch (error) {
            console.error("Error requesting a password reset:", error);
            return { success: false, error: "An unexpected error occurred." };
        }
    };

    const updatePassword = async (password: string) => {
        try {
            const { error } = await supabase.auth.updateUser({ password });

            if (error) {
                console.error("Error updating the password:", error);
                return { success: false, error: error.message };
            }

            return { success: true };
        } catch (error) {
            console.error("Error updating the password:", error);
            return { success: false, error: "An unexpected error occurred." };
        }
    };

    return (
        <AuthContext.Provider
            value={{ session, signUpNewUser, signInUser, signOut, requestPasswordReset, updatePassword }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const UserAuth = () => {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("UserAuth must be used inside AuthContextProvider");
    }

    return context;
};