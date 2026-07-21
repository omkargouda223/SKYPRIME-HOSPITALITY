"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

interface User {
    id: string;
    email: string;
    full_name: string;
    role: string;
}

interface AuthContextType {
    user: User | null;
    isLoggedIn: boolean;
    isLoading: boolean;
    checkAuth: () => Promise<void>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const checkAuth = useCallback(async () => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/me`, {
                credentials: "include",
            });
            if (response.ok) {
                const userData = await response.json();
                setUser(userData);
                localStorage.setItem("isLoggedIn", "true");
            } else {
                setUser(null);
                localStorage.removeItem("isLoggedIn");
            }
        } catch (error) {
            console.error("Auth check failed:", error);
            setUser(null);
            localStorage.removeItem("isLoggedIn");
        } finally {
            setIsLoading(false);
        }
    }, []);

    const logout = async () => {
        try {
            await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/logout`, {
                method: "POST",
                credentials: "include",
            });
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            setUser(null);
            localStorage.removeItem("isLoggedIn");
            window.dispatchEvent(new Event("storage"));
        }
    };

    useEffect(() => {
        checkAuth();
        
        // Listen for login/logout events from other tabs
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === "isLoggedIn") {
                checkAuth();
            }
        };
        window.addEventListener("storage", handleStorageChange);
        return () => window.removeEventListener("storage", handleStorageChange);
    }, [checkAuth]);

    return (
        <AuthContext.Provider value={{ user, isLoggedIn: !!user, isLoading, checkAuth, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
