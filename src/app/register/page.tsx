// src/app/register/page.tsx
"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { User, Mail, Lock, Phone, ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";

export default function RegisterPage() {
    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        phone: "",
        password: ""
    });
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const router = useRouter();

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: formData.email,
                    password: formData.password,
                    full_name: formData.fullName,
                    phone: formData.phone
                }),
            });

            if (response.ok) {
                router.push("/login?message=Account created successfully. Please login.");
            } else {
                let data;
                try {
                    data = await response.json();
                } catch {
                    data = { detail: "System is temporarily offline." };
                }
                const errorMessage = typeof data.detail === 'string' 
                    ? data.detail 
                    : JSON.stringify(data.detail);
                setError(errorMessage || "Registration failed. Please try again.");
            }
        } catch (err) {
            console.error("Registration error", err);
            setError("Something went wrong. Please check your connection.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden py-20">
            <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-yellow-500/20 rounded-full blur-[100px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-[100px]" />

            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="relative z-10 w-full max-w-md p-8 bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl"
            >
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-white mb-2">Create Account</h1>
                    <p className="text-gray-400 text-sm">Join Skyprime for premium airport experiences.</p>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm text-center">
                        {error}
                    </div>
                )}

                <form onSubmit={handleRegister} className="space-y-4">
                    <div className="relative group">
                        <label htmlFor="fullName" className="sr-only">Full Name</label>
                        <User className="absolute left-4 top-3.5 text-gray-400 w-5 h-5 group-focus-within:text-yellow-400 transition" />
                        <input
                            type="text" id="fullName" name="fullName" placeholder="Full Name" required
                            className="w-full bg-black/40 text-white pl-12 pr-4 py-3 rounded-lg border border-white/10 focus:border-yellow-500 focus:outline-none transition"
                            value={formData.fullName} onChange={handleChange}
                        />
                    </div>

                    <div className="relative group">
                        <label htmlFor="email" className="sr-only">Email Address</label>
                        <Mail className="absolute left-4 top-3.5 text-gray-400 w-5 h-5 group-focus-within:text-yellow-400 transition" />
                        <input
                            type="email" id="email" name="email" placeholder="Email Address" required
                            className="w-full bg-black/40 text-white pl-12 pr-4 py-3 rounded-lg border border-white/10 focus:border-yellow-500 focus:outline-none transition"
                            value={formData.email} onChange={handleChange}
                        />
                    </div>

                    <div className="relative group">
                        <label htmlFor="phone" className="sr-only">Phone Number</label>
                        <Phone className="absolute left-4 top-3.5 text-gray-400 w-5 h-5 group-focus-within:text-yellow-400 transition" />
                        <input
                            type="tel" id="phone" name="phone" placeholder="Phone (WhatsApp)" required
                            className="w-full bg-black/40 text-white pl-12 pr-4 py-3 rounded-lg border border-white/10 focus:border-yellow-500 focus:outline-none transition"
                            value={formData.phone} onChange={handleChange}
                        />
                    </div>

                    <div className="relative group">
                        <label htmlFor="password" className="sr-only">Password</label>
                        <Lock className="absolute left-4 top-3.5 text-gray-400 w-5 h-5 group-focus-within:text-yellow-400 transition" />
                        <input
                            type="password" id="password" name="password" placeholder="Password" required
                            className="w-full bg-black/40 text-white pl-12 pr-4 py-3 rounded-lg border border-white/10 focus:border-yellow-500 focus:outline-none transition"
                            value={formData.password} onChange={handleChange}
                        />
                    </div>

                    <button
                        type="submit" disabled={isLoading}
                        className="w-full bg-gradient-to-r from-yellow-500 to-yellow-600 text-black font-bold py-3 rounded-lg hover:shadow-[0_0_20px_rgba(250,204,21,0.4)] transition flex justify-center items-center gap-2"
                    >
                        {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Create Account <ArrowRight className="w-5 h-5" /></>}
                    </button>
                </form>

                <div className="mt-6 text-center text-xs text-gray-500">
                    Already have an account? <Link href="/login" className="text-yellow-500 hover:text-white transition underline">Login here</Link>
                </div>
            </motion.div>
        </div>
    );
}