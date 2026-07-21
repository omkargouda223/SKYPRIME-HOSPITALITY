// src/app/contact/page.tsx
"use client";
import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import { Mail, Phone, MapPin, Clock, CheckCircle, Loader2, AlertCircle, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function ContactPage() {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [errorModal, setErrorModal] = useState("");
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        service: "Meet & Greet Services",
        message: ""
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/contact/`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: formData.name,
                    email: formData.email,
                    service_interest: formData.service,
                    message: formData.message
                })
            });

            if (response.ok) {
                setIsSuccess(true);
                setFormData({ name: "", email: "", service: "Meet & Greet Services", message: "" });
            } else {
                setErrorModal("Something went wrong. Please try again.");
            }
        } catch (error) {
            console.error("Contact submission failed", error);
            setErrorModal("Network error. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen bg-neutral-950 text-white pt-6 relative overflow-hidden">
            <Navbar />

            <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 gap-16 relative z-10">

                {/* Left Side: Info */}
                <div>
                    <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="inline-block px-3 py-1 mb-6 border border-yellow-500/30 rounded-full bg-yellow-500/10 backdrop-blur-sm"
                    >
                        <span className="text-yellow-400 text-xs font-bold uppercase tracking-widest">
                            Skyprime Support
                        </span>
                    </motion.div>

                    <motion.h1 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        className="text-5xl font-bold mb-6 bg-gradient-to-r from-yellow-400 to-yellow-600 bg-clip-text text-transparent"
                    >
                        Get in Touch
                    </motion.h1>
                    <motion.p 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                        className="text-gray-400 mb-12 text-lg"
                    >
                        We offer seamless, luxury-driven airport experiences designed for comfort, speed, and peace of mind.
                        Contact us for VIP bookings or corporate travel inquiries.
                    </motion.p>

                    <div className="space-y-8">
                        {[
                            { icon: Phone, title: "Phone / WhatsApp", detail: "+91 84312 34402" },
                            { icon: Mail, title: "Email", detail: "skyprimehospitalityvip@gmail.com" },
                            { icon: MapPin, title: "Headquarters", detail: "Skyprime Hospitality, International Terminal" },
                            { icon: Clock, title: "Hours", detail: "24/7 Operational Support" }
                        ].map((item, i) => (
                            <motion.div 
                                key={i}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.3 + i * 0.1 }}
                                className="flex items-center gap-4 group"
                            >
                                <div className="p-4 bg-white/5 rounded-full border border-white/10 group-hover:border-yellow-500/50 transition">
                                    <item.icon className="text-yellow-500 w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg">{item.title}</h3>
                                    <p className="text-gray-400">{item.detail}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>

                {/* Right Side: Form */}
                <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.4 }}
                    className="bg-white/5 p-8 rounded-3xl border border-white/10 backdrop-blur-sm shadow-2xl relative"
                >
                    <AnimatePresence>
                        {isSuccess && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="absolute inset-0 bg-neutral-900/95 backdrop-blur-md rounded-3xl z-20 flex flex-col items-center justify-center p-8 text-center"
                            >
                                <div className="w-20 h-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mb-6">
                                    <CheckCircle className="w-10 h-10" />
                                </div>
                                <h3 className="text-3xl font-bold mb-4">Message Sent!</h3>
                                <p className="text-neutral-400 mb-8">
                                    Thank you for reaching out. Our team will get back to you via email or WhatsApp within 24 hours.
                                </p>
                                <button 
                                    onClick={() => setIsSuccess(false)}
                                    className="px-8 py-3 bg-yellow-500 text-black font-bold rounded-xl hover:bg-yellow-400 transition-all"
                                >
                                    SEND ANOTHER
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label htmlFor="name" className="block text-sm font-bold mb-2 text-gray-300">Full Name</label>
                            <input 
                                type="text" id="name" name="name" required 
                                value={formData.name} onChange={handleChange}
                                className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-white focus:border-yellow-500 outline-none transition" 
                                placeholder="e.g. Rahul Sharma" 
                            />
                        </div>
                        <div>
                            <label htmlFor="email" className="block text-sm font-bold mb-2 text-gray-300">Email Address</label>
                            <input 
                                type="email" id="email" name="email" required 
                                value={formData.email} onChange={handleChange}
                                className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-white focus:border-yellow-500 outline-none transition" 
                                placeholder="rahul@example.com" 
                            />
                        </div>
                        <div>
                            <label htmlFor="service" className="block text-sm font-bold mb-2 text-gray-300">Service Interest</label>
                            <select 
                                id="service"
                                name="service" 
                                value={formData.service} onChange={handleChange}
                                className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-white focus:border-yellow-500 outline-none transition appearance-none"
                            >
                                <option>Meet & Greet Services</option>
                                <option>Limousine Transfers</option>
                                <option>Airport Lounge Access</option>
                                <option>Transit Hotels</option>
                                <option>Corporate / Bulk Booking</option>
                            </select>
                        </div>
                        <div>
                            <label htmlFor="message" className="block text-sm font-bold mb-2 text-gray-300">Message</label>
                            <textarea 
                                id="message"
                                name="message" required 
                                value={formData.message} onChange={handleChange}
                                className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-white focus:border-yellow-500 outline-none h-32 transition resize-none" 
                                placeholder="Please provide flight details or special requests..."
                            ></textarea>
                        </div>
                        <button 
                            type="submit" 
                            disabled={isSubmitting}
                            className="w-full bg-yellow-500 hover:bg-yellow-400 disabled:bg-yellow-500/50 text-black font-black py-4 rounded-xl transition shadow-xl flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? <Loader2 className="animate-spin" /> : "SEND MESSAGE"}
                        </button>
                    </form>
                </motion.div>
            </div>

            {/* Custom Error Modal */}
            <AnimatePresence>
                {errorModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-neutral-900 border border-red-500/30 p-8 rounded-3xl max-w-md w-full relative shadow-[0_0_50px_rgba(239,68,68,0.15)] text-center"
                        >
                            <button
                                onClick={() => setErrorModal("")}
                                className="absolute top-4 right-4 text-neutral-500 hover:text-white transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                                <AlertCircle className="w-8 h-8" />
                            </div>

                            <h3 className="text-2xl font-bold mb-2 text-white">Error</h3>
                            <p className="text-neutral-400 text-sm mb-8">
                                {errorModal}
                            </p>

                            <button
                                onClick={() => setErrorModal("")}
                                className="w-full py-4 bg-white/10 text-white font-bold rounded-xl hover:bg-white/20 transition-colors"
                            >
                                Dismiss
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </main>
    );
}