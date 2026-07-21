"use client";
import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { getCurrencySymbol } from "@/lib/utils";
import Navbar from "@/components/Navbar";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, ArrowRight, Loader2, CheckCircle2, AlertCircle, X } from "lucide-react";
import Script from "next/script";

// Minimal shape of the Razorpay handler callback response
interface RazorpayResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
}

interface RazorpayOptions {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    handler: (response: RazorpayResponse) => void;
    prefill: { name: string; email: string };
    theme: { color: string };
    modal: { ondismiss: () => void };
}

interface RazorpayInstance {
    open: () => void;
}

declare global {
    interface Window {
        Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
    }
}

interface Booking {
    id: string;
    booking_reference: string;
    airport_code: string;
    total_amount: number;
    subtotal?: number;
    cgst_rate?: number;
    sgst_rate?: number;
    igst_rate?: number;
    cgst_amount?: number;
    sgst_amount?: number;
    igst_amount?: number;
    tax_amount?: number;
    invoice_number?: string;
    user_name: string;
    user_email: string;
    vehicle_name?: string;
    zone_name?: string;
    currency?: string;
}

export default function PaymentPage() {
    const { id: bookingId } = useParams();
    const router = useRouter();
    const [booking, setBooking] = useState<Booking | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const [errorModal, setErrorModal] = useState("");

    useEffect(() => {
        const fetchBooking = async () => {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings/${bookingId}`, {
                    credentials: "include"
                });
                if (response.ok) {
                    const data = await response.json();
                    setBooking(data);
                } else if (response.status === 401) {
                    localStorage.removeItem("isLoggedIn");
                    router.push(`/login?redirect=/payment/${bookingId}`);
                } else {
                    router.push("/bookings");
                }
            } catch (error) {
                console.error("Failed to fetch booking:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchBooking();
    }, [bookingId, router]);

    const handlePayment = async () => {
        if (typeof window === "undefined" || !window.Razorpay) {
            setErrorModal("Secure payment gateway is still loading. Please wait a moment and try again.");
            return;
        }
        setIsProcessing(true);
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payments/initiate`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    booking_id: bookingId,
                    gateway: "razorpay"
                })
            });

            if (response.ok) {
                const paymentData = await response.json();
                console.log("Payment Initiation Data:", paymentData);
                
                const options = {
                    key: paymentData.gateway_data.key_id,
                    amount: paymentData.gateway_data.amount,
                    currency: paymentData.gateway_data.currency,
                    name: "Skyprime Hospitality",
                    description: "Premium Airport Service",
                    order_id: paymentData.gateway_data.order_id,
                    handler: async function (response: RazorpayResponse) {
                        // Verify Payment
                        try {
                            const verifyRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/payments/verify`, {
                                method: "POST",
                                headers: {
                                    "Content-Type": "application/json",
                                },
                                credentials: "include",
                                body: JSON.stringify({
                                    payment_id: paymentData.id,
                                    razorpay_payment_id: response.razorpay_payment_id,
                                    razorpay_order_id: response.razorpay_order_id,
                                    razorpay_signature: response.razorpay_signature
                                })
                            });
                            if (verifyRes.ok) {
                                router.push("/payment/success");
                            } else {
                                setErrorModal("Payment verification failed. Please contact support.");
                            }
                        } catch (err) {
                            console.error("Verification error:", err);
                            setErrorModal("Something went wrong during verification.");
                        } finally {
                            setIsProcessing(false);
                        }
                    },
                    prefill: {
                        name: booking?.user_name || "",
                        email: booking?.user_email || ""
                    },
                    theme: {
                        color: "#EAB308"
                    },
                    modal: {
                        ondismiss: function() {
                            setIsProcessing(false);
                        }
                    }
                };
                const rzp = new window.Razorpay(options);
                rzp.open();
            } else if (response.status === 401) {
                localStorage.removeItem("isLoggedIn");
                router.push(`/login?redirect=/payment/${bookingId}`);
            } else {
                const errorData = await response.json();
                const errorMessage = typeof errorData.detail === 'string' 
                    ? errorData.detail 
                    : JSON.stringify(errorData.detail);
                setErrorModal(errorMessage || "Payment initiation failed.");
                setIsProcessing(false);
            }
        } catch (error) {
            console.error("Payment initiation failed:", error);
            setErrorModal("Payment could not be initiated. Please check your connection.");
            setIsProcessing(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-10 h-10 text-yellow-500 animate-spin" />
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-neutral-950 text-white pb-20">
            <Script src="https://checkout.razorpay.com/v1/checkout.js" />
            <Navbar />
            
            <div className="pt-24 px-6 max-w-4xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    
                    {/* Order Summary */}
                    <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="space-y-8"
                    >
                        <div>
                            <h1 className="text-4xl font-bold mb-2">Secure Checkout</h1>
                            <p className="text-gray-400">Complete your luxury service reservation.</p>
                        </div>

                        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-xl">
                            <h3 className="text-lg font-bold mb-6 uppercase tracking-widest text-yellow-500">Order Summary</h3>
                            <div className="space-y-4">
                                {/* Service details */}
                                <div className="flex justify-between border-b border-white/5 pb-4">
                                    <span className="text-gray-400">Service / Vehicle</span>
                                    <span className="font-bold">{booking?.vehicle_name || "Premium Airport Service"}</span>
                                </div>
                                {booking?.zone_name && (
                                    <div className="flex justify-between border-b border-white/5 pb-4">
                                        <span className="text-gray-400">Zone / Package Type</span>
                                        <span className="font-bold">{booking?.zone_name}</span>
                                    </div>
                                )}
                                <div className="flex justify-between border-b border-white/5 pb-4">
                                    <span className="text-gray-400">Reference</span>
                                    <span className="font-mono text-xs">{booking?.booking_reference}</span>
                                </div>
                                <div className="flex justify-between border-b border-white/5 pb-4">
                                    <span className="text-gray-400">Airport</span>
                                    <span className="font-bold">{booking?.airport_code}</span>
                                </div>

                                {/* Tax breakdown section */}
                                <div className="bg-white/[0.02] rounded-2xl p-4 space-y-3 border border-white/5">
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Subtotal</span>
                                        <span className="font-bold">{getCurrencySymbol(booking?.currency)}{(booking?.subtotal ?? booking?.total_amount ?? 0).toLocaleString()}</span>
                                    </div>
                                    {(booking?.cgst_amount ?? 0) > 0 && (
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-500">CGST @ {booking?.cgst_rate}%</span>
                                            <span className="text-gray-300">{getCurrencySymbol(booking?.currency)}{booking?.cgst_amount?.toLocaleString()}</span>
                                        </div>
                                    )}
                                    {(booking?.sgst_amount ?? 0) > 0 && (
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-500">SGST @ {booking?.sgst_rate}%</span>
                                            <span className="text-gray-300">{getCurrencySymbol(booking?.currency)}{booking?.sgst_amount?.toLocaleString()}</span>
                                        </div>
                                    )}
                                    {(booking?.igst_amount ?? 0) > 0 && (
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-500">IGST @ {booking?.igst_rate}%</span>
                                            <span className="text-gray-300">{getCurrencySymbol(booking?.currency)}{booking?.igst_amount?.toLocaleString()}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between border-t border-white/5 pt-3">
                                        <span className="text-gray-400 flex items-center gap-2">
                                            Total Tax
                                            {((booking?.tax_amount ?? 0) === 0) && (
                                                <span className="px-2 py-0.5 bg-green-500/10 text-green-400 text-[10px] uppercase font-bold tracking-widest rounded">
                                                    Zero Rated
                                                </span>
                                            )}
                                        </span>
                                        <span className="font-bold">{getCurrencySymbol(booking?.currency)}{(booking?.tax_amount ?? 0).toLocaleString()}</span>
                                    </div>
                                </div>

                                {/* Grand Total */}
                                <div className="flex justify-between pt-4 border-t border-white/10">
                                    <span className="text-xl font-bold">Grand Total</span>
                                    <span className="text-2xl font-black text-yellow-500">{getCurrencySymbol(booking?.currency)}{booking?.total_amount?.toLocaleString()}</span>
                                </div>

                                {/* Invoice number */}
                                {booking?.invoice_number && (
                                    <div className="flex justify-between text-sm pt-1">
                                        <span className="text-gray-500">Invoice #</span>
                                        <span className="font-mono text-xs text-gray-400">{booking?.invoice_number}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center gap-4 text-xs text-gray-500 bg-white/5 p-4 rounded-xl">
                            <ShieldCheck className="w-8 h-8 text-green-500" />
                            <p>Your payment information is encrypted and processed securely. We do not store your card details.</p>
                        </div>
                    </motion.div>

                    {/* Payment Selection */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="space-y-6"
                    >
                        <h3 className="text-xl font-bold mb-4">Payment Method</h3>
                        
                        {/* Razorpay Option */}
                        <div 
                            className="p-6 rounded-2xl border-2 border-yellow-500 bg-yellow-500/10"
                        >
                            <div className="flex justify-between items-center">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-white text-xs">RZP</div>
                                    <div>
                                        <p className="font-bold">Razorpay</p>
                                        <p className="text-[10px] text-gray-400">Cards, UPI, Netbanking (Domestic & International)</p>
                                    </div>
                                </div>
                                <CheckCircle2 className="text-yellow-500" />
                            </div>
                        </div>

                        <button
                            onClick={handlePayment}
                            disabled={isProcessing}
                            className="w-full py-5 bg-yellow-500 text-black font-black rounded-2xl shadow-[0_0_30px_rgba(250,204,21,0.3)] hover:scale-[1.02] transition-all active:scale-95 flex items-center justify-center gap-3 disabled:opacity-50"
                        >
                            {isProcessing ? <Loader2 className="animate-spin" /> : <>PAY NOW <ArrowRight className="w-5 h-5" /></>}
                        </button>
                    </motion.div>

                </div>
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
