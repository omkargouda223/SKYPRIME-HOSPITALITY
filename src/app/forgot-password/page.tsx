// src/app/forgot-password/page.tsx
"use client";
import React, { useState } from "react";
import { motion } from "framer-motion";
import { Mail, ArrowRight, Loader2, CheckCircle, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [state, setState] = useState<"request" | "sent">("request");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/forgot-password`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ email }),
            });

            if (response.ok) {
                setState("sent");
            } else {
                const errorData = await response.json();
                const errorMessage = typeof errorData.detail === "string"
                    ? errorData.detail
                    : JSON.stringify(errorData.detail);
                setError(errorMessage || "Something went wrong. Please try again.");
            }
        } catch (err) {
            console.error("Forgot password error", err);
            setError("Something went wrong. Please check your connection.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden">

            {/* Background Animated Blobs */}
            <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-yellow-500/20 rounded-full blur-[100px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-[100px]" />

            {/* The Glass Card */}
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 w-full max-w-md p-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl"
            >
                {state === "request" ? (
                    <>
                        <div className="text-center mb-8">
                            <h1 className="text-3xl font-bold text-white mb-2">Forgot Password</h1>
                            <p className="text-gray-400 text-sm">Enter your email and we&apos;ll send you a reset link.</p>
                        </div>

                        {error && (
                            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm text-center">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-6">

                            {/* Email Input */}
                            <div className="relative group">
                                <Mail className="absolute left-4 top-3.5 text-gray-400 w-5 h-5 group-focus-within:text-yellow-400 transition" />
                                <input
                                    type="email"
                                    placeholder="you@example.com"
                                    required
                                    className="w-full bg-black/40 text-white pl-12 pr-4 py-3 rounded-lg border border-white/10 focus:border-yellow-500 focus:outline-none focus:ring-1 focus:ring-yellow-500 transition placeholder-gray-600"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 text-black font-bold py-3 rounded-lg hover:shadow-[0_0_20px_rgba(250,204,21,0.4)] transition flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Send Reset Link <ArrowRight className="w-5 h-5" /></>}
                            </button>

                        </form>

                        <div className="mt-8 text-center text-sm text-gray-400">
                            <Link href="/login" className="text-yellow-500 hover:text-yellow-400 transition font-bold underline inline-flex items-center gap-1">
                                <ArrowLeft className="w-4 h-4" /> Back to Login
                            </Link>
                        </div>
                    </>
                ) : (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                        className="text-center"
                    >
                        <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-green-500/10 flex items-center justify-center">
                            <CheckCircle className="w-8 h-8 text-green-500" />
                        </div>
                        <h2 className="text-2xl font-bold text-white mb-2">Check Your Email</h2>
                        <p className="text-gray-400 text-sm mb-8">
                            If an account exists for <span className="text-white font-medium">{email}</span>, we&apos;ve sent a password reset link.
                        </p>
                        <Link
                            href="/login"
                            className="px-8 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 text-black font-bold rounded-lg hover:shadow-[0_0_20px_rgba(250,204,21,0.4)] transition inline-flex items-center gap-2"
                        >
                            <ArrowLeft className="w-5 h-5" /> Back to Login
                        </Link>
                    </motion.div>
                )}

            </motion.div>
        </div>
    );
}
