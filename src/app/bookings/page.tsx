"use client";
import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, MapPin, Users, Clock, ArrowRight, Loader2, User, Plane, FileText, AlertCircle, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getCurrencySymbol } from "@/lib/utils";

interface Booking {
    id: string;
    booking_reference: string;
    airport_code: string;
    travel_date: string;
    passengers: number;
    passport_number?: string;
    flight_number?: string;
    status: string;
    payment_status: string;
    total_amount: number;
    invoice_number?: string;
    subtotal?: number;
    tax_amount?: number;
    currency?: string;
}

export default function MyBookingsPage() {
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [cancellingId, setCancellingId] = useState<string | null>(null);
    const [bookingToCancel, setBookingToCancel] = useState<string | null>(null);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [errorModal, setErrorModal] = useState("");
    const router = useRouter();

    useEffect(() => {
        const fetchBookings = async () => {
            if (!localStorage.getItem("isLoggedIn")) {
                router.push("/login?redirect=/bookings");
                return;
            }

            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings/`, {
                    credentials: "include"
                });
                if (response.ok) {
                    const data = await response.json();
                    setBookings(data);
                } else if (response.status === 401) {
                    // Cookie is invalid or expired
                    localStorage.removeItem("isLoggedIn");
                    router.push("/login?redirect=/bookings");
                }
            } catch (error) {
                console.error("Failed to fetch bookings:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchBookings();
    }, [router]);

    const initiateCancel = (id: string) => {
        setBookingToCancel(id);
        setShowCancelModal(true);
    };

    const confirmCancel = async () => {
        if (!bookingToCancel) return;
        
        setCancellingId(bookingToCancel);
        setShowCancelModal(false);
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings/${bookingToCancel}/cancel`, {
                method: "POST",
                credentials: "include"
            });
            if (response.ok) {
                setBookings(prev => prev.map(b => b.id === bookingToCancel ? { ...b, status: 'cancelled' } : b));
            } else if (response.status === 401) {
                localStorage.removeItem("isLoggedIn");
                router.push("/login?redirect=/bookings");
            } else {
                const errorData = await response.json();
                const errorMessage = typeof errorData.detail === 'string' 
                    ? errorData.detail 
                    : JSON.stringify(errorData.detail);
                setErrorModal(errorMessage || "Failed to cancel booking. Please try again.");
            }
        } catch (error) {
            console.error("Cancel failed:", error);
            setErrorModal("Something went wrong while cancelling. Please try again.");
        } finally {
            setCancellingId(null);
            setBookingToCancel(null);
        }
    };

    const getStatusColor = (status: string) => {
        switch (status.toLowerCase()) {
            case "confirmed": return "text-green-400 bg-green-500/10 border-green-500/20";
            case "pending": return "text-yellow-400 bg-yellow-500/10 border-yellow-500/20";
            case "cancelled": return "text-red-400 bg-red-500/10 border-red-500/20";
            default: return "text-gray-400 bg-gray-500/10 border-gray-500/20";
        }
    };

    return (
        <>
        <main className="min-h-screen bg-neutral-950 text-white pb-20">
            <Navbar />
            
            <div className="pt-24 px-6 max-w-6xl mx-auto">
                <div className="flex justify-between items-end mb-12">
                    <div>
                        <h1 className="text-4xl font-black mb-2">My Bookings</h1>
                        <p className="text-gray-400">Manage your upcoming luxury airport experiences.</p>
                    </div>
                </div>

                {isLoading ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="w-10 h-10 text-yellow-500 animate-spin" />
                    </div>
                ) : bookings.length === 0 ? (
                    <div className="text-center py-20 bg-white/5 border border-white/10 rounded-3xl backdrop-blur-sm">
                        <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-6" />
                        <h3 className="text-xl font-bold mb-2">No bookings found</h3>
                        <p className="text-gray-500 mb-8">You haven&apos;t reserved any services yet.</p>
                        <Link href="/services">
                            <button className="px-8 py-3 bg-yellow-500 text-black font-bold rounded-full hover:bg-yellow-400 transition-all">
                                EXPLORE SERVICES
                            </button>
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6">
                        {bookings.map((booking: Booking) => (
                            <motion.div
                                key={booking.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-neutral-900/50 border border-white/10 p-6 rounded-3xl backdrop-blur-sm flex flex-col md:flex-row justify-between items-center gap-8 hover:border-white/20 transition-all"
                            >
                                <div className="flex flex-col md:flex-row items-center gap-8 w-full">
                                    <div className="w-16 h-16 bg-yellow-500/10 rounded-2xl flex items-center justify-center shrink-0">
                                        <Clock className="w-8 h-8 text-yellow-500" />
                                    </div>
                                    
                                    <div className="flex-grow space-y-2 text-center md:text-left">
                                        <div className="flex items-center gap-3 justify-center md:justify-start">
                                            <span className="font-mono text-xs text-yellow-500/60">{booking.booking_reference}</span>
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border ${getStatusColor(booking.status)}`}>
                                                {booking.status}
                                            </span>
                                        </div>
                                        <h3 className="text-xl font-bold">Premium Reservation</h3>
                                        <div className="flex flex-wrap justify-center md:justify-start gap-6 text-sm text-gray-400">
                                            <div className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {booking.airport_code}</div>
                                            <div className="flex items-center gap-2"><Calendar className="w-4 h-4" /> {new Date(booking.travel_date).toLocaleDateString()}</div>
                                            <div className="flex items-center gap-2"><Users className="w-4 h-4" /> {booking.passengers} Pax</div>
                                            {booking.passport_number && (
                                                <div className="flex items-center gap-2"><User className="w-4 h-4 text-blue-400" /> {booking.passport_number}</div>
                                            )}
                                            {booking.flight_number && (
                                                <div className="flex items-center gap-2"><Plane className="w-4 h-4 text-yellow-500" /> {booking.flight_number}</div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6 w-full md:w-auto border-t md:border-t-0 md:border-l border-white/10 pt-6 md:pt-0 md:pl-8">
                                    <div className="text-center md:text-right flex-grow">
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mb-1">Amount</p>
                                        <p className="text-xl font-black text-white">{getCurrencySymbol(booking.currency)}{booking.total_amount.toLocaleString()}</p>
                                        {booking.tax_amount != null && booking.tax_amount > 0 && (
                                            <p className="text-[10px] text-gray-500 mt-1">{getCurrencySymbol(booking.currency)}{booking.subtotal?.toLocaleString()} + {getCurrencySymbol(booking.currency)}{booking.tax_amount?.toLocaleString()} GST</p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-4">
                                        {booking.status !== "cancelled" && (
                                            <button 
                                                onClick={() => initiateCancel(booking.id)}
                                                disabled={cancellingId === booking.id}
                                                className="px-4 py-3 bg-red-500/10 text-red-500 border border-red-500/20 text-xs font-bold rounded-xl hover:bg-red-500 hover:text-white transition-all disabled:opacity-50"
                                            >
                                                {cancellingId === booking.id ? <Loader2 className="w-4 h-4 animate-spin" /> : "CANCEL"}
                                            </button>
                                        )}
                                        {booking.payment_status === "pending" && booking.status !== "cancelled" && (
                                            <Link href={`/payment/${booking.id}`}>
                                                <button className="px-6 py-3 bg-white text-black font-black text-xs rounded-xl hover:bg-yellow-500 transition-all flex items-center gap-2 whitespace-nowrap">
                                                    PAY NOW <ArrowRight className="w-4 h-4" />
                                                </button>
                                            </Link>
                                        )}
                                        {booking.payment_status === "paid" && booking.invoice_number && (
                                            <Link
                                                href={`/invoice/${booking.id}`}
                                                className="px-4 py-3 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-bold rounded-xl hover:bg-emerald-500 hover:text-white transition-all flex items-center gap-2"
                                            >
                                                <FileText className="w-4 h-4" /> VIEW INVOICE
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </main>

            {/* Custom Cancel Confirmation Modal */}
            <AnimatePresence>
                {showCancelModal && (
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
                            className="bg-neutral-900 border border-white/10 p-8 rounded-3xl max-w-md w-full relative shadow-2xl text-center"
                        >
                            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                                <AlertCircle className="w-8 h-8" />
                            </div>

                            <h3 className="text-2xl font-bold mb-2 text-white">Cancel Booking?</h3>
                            <p className="text-neutral-400 text-sm mb-8">
                                Are you sure you want to cancel this booking? This action cannot be undone and standard cancellation policies will apply.
                            </p>

                            <div className="flex gap-4">
                                <button
                                    onClick={() => { setShowCancelModal(false); setBookingToCancel(null); }}
                                    className="flex-1 py-4 bg-white/5 text-white font-bold rounded-xl hover:bg-white/10 transition-colors"
                                >
                                    Keep Booking
                                </button>
                                <button
                                    onClick={confirmCancel}
                                    className="flex-1 py-4 bg-red-500 text-white font-bold rounded-xl hover:bg-red-600 transition-colors shadow-[0_0_20px_rgba(239,68,68,0.3)]"
                                >
                                    Yes, Cancel It
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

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
        </>
    );
}
