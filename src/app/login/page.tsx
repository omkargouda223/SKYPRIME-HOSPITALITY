// src/app/login/page.tsx
"use client";
import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, Mail, ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-black flex items-center justify-center"><Loader2 className="w-10 h-10 text-yellow-500 animate-spin" /></div>}>
            <LoginForm />
        </Suspense>
    );
}

function LoginForm() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const router = useRouter();
    const searchParams = useSearchParams();
    
    const { checkAuth } = useAuth();
    
    // Improved redirect logic to handle query params
    const getRedirectUrl = () => {
        const redirectPath = searchParams.get("redirect");
        if (!redirectPath) return "/";
        
        // Check if there are other params besides 'redirect' to rebuild the full original URL
        const params = new URLSearchParams();
        searchParams.forEach((value, key) => {
            if (key !== "redirect") params.append(key, value);
        });
        
        const queryString = params.toString();
        return queryString ? `${redirectPath}?${queryString}` : redirectPath;
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        try {
            const formData = new URLSearchParams();
            formData.append("username", email);
            formData.append("password", password);

            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: formData,
                credentials: "include",
            });

            if (response.ok) {
                // Update global auth state instead of manually dispatching storage events
                await checkAuth();

                const targetUrl = getRedirectUrl();

                // Check user role to redirect admin to dashboard
                const userRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/me`, {
                    credentials: "include",
                });
                
                if (userRes.ok) {
                    const userData = await userRes.json();
                    if (userData.role === "admin" && targetUrl === "/") {
                        router.push("/admin");
                    } else {
                        router.push(targetUrl);
                    }
                } else {
                    router.push(targetUrl);
                }
            } else {
                let errorData;
                try {
                    errorData = await response.json();
                } catch {
                    errorData = { detail: "System is temporarily offline." };
                }
                const errorMessage = typeof errorData.detail === 'string' 
                    ? errorData.detail 
                    : JSON.stringify(errorData.detail);
                setError(errorMessage || "Invalid email or password");
            }
        } catch (err) {
            console.error("Login error", err);
            setError("Something went wrong. Please check your connection.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden">

            {/* Background Animated Blobs (The "Glow") */}
            <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-yellow-500/20 rounded-full blur-[100px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-[100px]" />

            {/* The Glass Card */}
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 w-full max-w-md p-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl"
            >
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
                    <p className="text-gray-400 text-sm">Access your specialized concierge portal.</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-6">

                    {/* Email Input */}
                    <div className="relative group">
                        <label htmlFor="email" className="sr-only">Email Address</label>
                        <Mail className="absolute left-4 top-3.5 text-gray-400 w-5 h-5 group-focus-within:text-yellow-400 transition" />
                        <input
                            type="email"
                            id="email"
                            placeholder="admin@airport.com"
                            required
                            className="w-full bg-black/40 text-white pl-12 pr-4 py-3 rounded-lg border border-white/10 focus:border-yellow-500 focus:outline-none focus:ring-1 focus:ring-yellow-500 transition placeholder-gray-600"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    {/* Password Input */}
                    <div className="relative group">
                        <label htmlFor="password" className="sr-only">Password</label>
                        <Lock className="absolute left-4 top-3.5 text-gray-400 w-5 h-5 group-focus-within:text-yellow-400 transition" />
                        <input
                            type="password"
                            id="password"
                            placeholder="••••••••"
                            required
                            className="w-full bg-black/40 text-white pl-12 pr-4 py-3 rounded-lg border border-white/10 focus:border-yellow-500 focus:outline-none focus:ring-1 focus:ring-yellow-500 transition placeholder-gray-600"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>

                    {/* Login Button */}
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 text-black font-bold py-3 rounded-lg hover:shadow-[0_0_20px_rgba(250,204,21,0.4)] transition flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Sign In <ArrowRight className="w-5 h-5" /></>}
                    </button>

                </form>

                <div className="mt-4 text-center">
                    <Link href="/forgot-password" className="text-sm text-gray-400 hover:text-yellow-400 transition">
                        Forgot your password?
                    </Link>
                </div>

                <div className="mt-8 text-center text-sm text-gray-400">
                    Don&apos;t have an account?{" "}
                    <Link href="/register" className="text-yellow-500 hover:text-yellow-400 transition font-bold underline">
                        Register here
                    </Link>
                </div>

                <div className="mt-6 text-center text-xs text-gray-500">
                    <Link href="/" className="hover:text-white transition underline">
                        Back to Website
                    </Link>
                </div>

            </motion.div>
        </div>
    );
}