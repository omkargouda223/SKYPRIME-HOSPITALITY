"use client";
import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { motion } from "framer-motion";
import { CheckCircle, Calendar, ArrowRight, Download } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

export default function PaymentSuccessPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-neutral-950" />}>
            <PaymentSuccessContent />
        </Suspense>
    );
}

function PaymentSuccessContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const bookingId = searchParams.get("booking_id");
    return (
        <main className="min-h-screen bg-neutral-950 text-white pb-20">
            <Navbar />
            
            <div className="pt-24 px-6 max-w-2xl mx-auto text-center">
                <motion.div
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 200, damping: 20 }}
                    className="mb-8 flex justify-center"
                >
                    <div className="w-24 h-24 bg-green-500/20 rounded-full flex items-center justify-center border-4 border-green-500">
                        <CheckCircle className="w-12 h-12 text-green-500" />
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                >
                    <h1 className="text-4xl md:text-5xl font-black mb-4">Payment Successful</h1>
                    <p className="text-gray-400 text-lg mb-12">Your luxury airport experience is now confirmed. We&apos;ve sent the details to your email.</p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12">
                        <Link href="/bookings" className="group p-6 bg-white/5 border border-white/10 rounded-2xl hover:border-yellow-500/50 transition-all">
                            <Calendar className="w-8 h-8 text-yellow-500 mb-4 mx-auto" />
                            <h3 className="font-bold mb-1">View Bookings</h3>
                            <p className="text-xs text-gray-500">Track your service status</p>
                        </Link>
                        
                        <div 
                            onClick={() => bookingId ? router.push(`/invoice/${bookingId}`) : null}
                            className={`group p-6 bg-white/5 border border-white/10 rounded-2xl cursor-pointer transition-all ${bookingId ? 'hover:border-blue-500/50' : 'opacity-50 cursor-not-allowed'}`}
                        >
                            <Download className="w-8 h-8 text-blue-500 mb-4 mx-auto" />
                            <h3 className="font-bold mb-1">Get Invoice</h3>
                            <p className="text-xs text-gray-500">Download PDF receipt</p>
                            {!bookingId && <p className="text-xs text-red-500 mt-2">Invoice ID not available</p>}
                        </div>
                    </div>

                    <Link href="/">
                        <button className="px-12 py-4 border border-white/20 rounded-full font-bold hover:bg-white hover:text-black transition-all flex items-center gap-3 mx-auto">
                            BACK TO HOME <ArrowRight className="w-5 h-5" />
                        </button>
                    </Link>
                </motion.div>
            </div>
        </main>
    );
}
