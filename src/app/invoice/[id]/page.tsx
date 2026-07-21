"use client";
import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { getCurrencySymbol } from "@/lib/utils";
import { Loader2, Download, ArrowLeft, AlertCircle } from "lucide-react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface InvoiceData {
    invoice_number: string;
    date: string;
    company: {
        name: string;
        gstin: string;
        address: string;
        sac_code: string;
    };
    customer: {
        name: string;
        email: string;
        gstin: string | null;
    };
    booking: {
        reference: string;
        service: string;
        airport: string;
        travel_date: string;
        passengers: number;
    };
    amounts: {
        subtotal: number;
        cgst_rate: number;
        sgst_rate: number;
        igst_rate: number;
        cgst_amount: number;
        sgst_amount: number;
        igst_amount: number;
        tax_amount: number;
        total_amount: number;
        currency: string;
    };
}

export default function InvoicePage() {
    const { id } = useParams();
    const router = useRouter();
    const [invoice, setInvoice] = useState<InvoiceData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorModal, setErrorModal] = useState("");

    useEffect(() => {
        const fetchInvoice = async () => {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/invoices/${id}`, {
                    credentials: "include"
                });
                if (response.ok) {
                    const data = await response.json();
                    setInvoice(data);
                } else if (response.status === 401) {
                    router.push(`/login?redirect=/invoice/${id}`);
                } else {
                    setErrorModal("Failed to load invoice or it has not been generated yet.");
                }
            } catch (error) {
                console.error("Failed to fetch invoice:", error);
            } finally {
                setIsLoading(false);
            }
        };
        fetchInvoice();
    }, [id, router]);

    const handlePrint = () => {
        window.print();
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-10 h-10 text-yellow-500 animate-spin" />
            </div>
        );
    }

    if (errorModal) {
        return (
            <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
                <div className="bg-neutral-900 border border-red-500/30 p-8 rounded-3xl max-w-md w-full relative shadow-[0_0_50px_rgba(239,68,68,0.15)] text-center">
                    <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                        <AlertCircle className="w-8 h-8" />
                    </div>
                    <h3 className="text-2xl font-bold mb-2 text-white">Error</h3>
                    <p className="text-neutral-400 text-sm mb-8">{errorModal}</p>
                    <button
                        onClick={() => { setErrorModal(""); router.push("/bookings"); }}
                        className="w-full py-4 bg-white/10 text-white font-bold rounded-xl hover:bg-white/20 transition-colors"
                    >
                        Back to Bookings
                    </button>
                </div>
            </div>
        );
    }

    if (!invoice) return null;

    const { company, customer, booking, amounts } = invoice;
    
    // Format dates
    const invoiceDate = new Date(invoice.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const travelDate = new Date(booking.travel_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    
    // Determine supply type
    const supplyType = amounts.igst_amount > 0 ? "Inter-State" : "Intra-State";

    return (
        <div className="min-h-screen bg-neutral-950 text-white font-sans selection:bg-yellow-500/30">
            {/* Non-printable action bar */}
            <div className="print:hidden bg-neutral-900 border-b border-white/10 p-4 sticky top-0 z-10 flex justify-between items-center px-8">
                <Link href="/bookings" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Back to Bookings
                </Link>
                <button 
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-6 py-2 bg-yellow-500 text-black font-bold rounded-lg hover:bg-yellow-400 transition-colors shadow-[0_0_15px_rgba(250,204,21,0.2)]"
                >
                    <Download className="w-4 h-4" /> Download PDF / Print
                </button>
            </div>

            {/* Printable Invoice Container */}
            <div className="max-w-4xl mx-auto my-12 print:my-0 print:max-w-none">
                
                {/* The actual invoice card */}
                <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-12 print:p-8 print:border-none print:rounded-none relative overflow-hidden shadow-2xl">
                    
                    {/* Decorative gradient glow (hidden in print) */}
                    <div className="absolute top-0 right-0 w-96 h-96 bg-yellow-500/10 blur-[100px] rounded-full pointer-events-none print:hidden -translate-y-1/2 translate-x-1/2"></div>
                    
                    {/* Header */}
                    <div className="flex justify-between items-start mb-12 relative z-10">
                        <div>
                            <h1 className="text-2xl font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 to-yellow-600 mb-2">
                                {company.name.toUpperCase()}
                            </h1>
                            <div className="text-xs text-gray-400 space-y-1">
                                <p>{company.address}</p>
                                <p><span className="text-gray-500">GSTIN:</span> <span className="text-white font-mono">{company.gstin}</span></p>
                                <p><span className="text-gray-500">SAC Code:</span> {company.sac_code}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <h2 className="text-3xl font-light text-yellow-500 tracking-wider mb-4 border-b border-yellow-500/30 pb-2 inline-block">TAX INVOICE</h2>
                            <div className="text-sm space-y-1">
                                <p className="flex justify-end gap-4"><span className="text-gray-500">Invoice No:</span> <span className="font-mono text-white">{invoice.invoice_number}</span></p>
                                <p className="flex justify-end gap-4"><span className="text-gray-500">Date:</span> <span className="text-white">{invoiceDate}</span></p>
                                <p className="flex justify-end gap-4"><span className="text-gray-500">Booking Ref:</span> <span className="font-mono text-white">{booking.reference}</span></p>
                            </div>
                        </div>
                    </div>

                    {/* Bill To */}
                    <div className="mb-12 relative z-10 p-6 bg-white/[0.02] border border-white/5 rounded-xl">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-yellow-500/70 mb-4 border-b border-white/5 pb-2">Billed To</h3>
                        <div className="text-sm space-y-1">
                            <p className="font-bold text-lg text-white">{customer.name}</p>
                            <p className="text-gray-400">{customer.email}</p>
                            {customer.gstin && (
                                <p className="text-gray-400 pt-2"><span className="text-gray-500">GSTIN:</span> <span className="font-mono text-white">{customer.gstin}</span></p>
                            )}
                        </div>
                    </div>

                    {/* Table */}
                    <div className="mb-12 relative z-10">
                        <table className="w-full text-left text-sm border-collapse">
                            <thead>
                                <tr className="border-b border-white/10 text-xs uppercase tracking-widest text-gray-500">
                                    <th className="py-4 font-normal">Description</th>
                                    <th className="py-4 font-normal">Airport</th>
                                    <th className="py-4 font-normal text-center">Travel Date</th>
                                    <th className="py-4 font-normal text-center">Pax</th>
                                    <th className="py-4 font-normal text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr className="border-b border-white/5 group">
                                    <td className="py-6 font-medium text-white">{booking.service}</td>
                                    <td className="py-6 text-gray-400">{booking.airport}</td>
                                    <td className="py-6 text-center text-gray-400">{travelDate}</td>
                                    <td className="py-6 text-center text-gray-400">{booking.passengers}</td>
                                    <td className="py-6 text-right font-medium text-white">{getCurrencySymbol(amounts.currency)}{(amounts.subtotal ?? amounts.total_amount ?? 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {/* Totals */}
                    <div className="flex justify-end relative z-10">
                        <div className="w-full max-w-sm space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-400">Subtotal</span>
                                <span>{getCurrencySymbol(amounts.currency)}{(amounts.subtotal ?? amounts.total_amount ?? 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                            </div>
                            
                            {amounts.cgst_amount > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">CGST @ {amounts.cgst_rate}%</span>
                                    <span className="text-gray-300">{getCurrencySymbol(amounts.currency)}{amounts.cgst_amount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                                </div>
                            )}
                            
                            {amounts.sgst_amount > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">SGST @ {amounts.sgst_rate}%</span>
                                    <span className="text-gray-300">{getCurrencySymbol(amounts.currency)}{amounts.sgst_amount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                                </div>
                            )}
                            
                            {amounts.igst_amount > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">IGST @ {amounts.igst_rate}%</span>
                                    <span className="text-gray-300">{getCurrencySymbol(amounts.currency)}{amounts.igst_amount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                                </div>
                            )}

                            <div className="flex justify-between text-sm border-t border-white/10 pt-3">
                                <span className="text-gray-400">Total Tax</span>
                                <span>{getCurrencySymbol(amounts.currency)}{(amounts.tax_amount ?? 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
                            </div>

                            <div className="flex justify-between items-center border-t border-white/20 pt-4 mt-4">
                                <span className="text-lg font-bold uppercase tracking-widest text-gray-300">Grand Total</span>
                                <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-yellow-600">
                                    {getCurrencySymbol(amounts.currency)}{amounts.total_amount.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-20 pt-8 border-t border-white/10 flex justify-between items-end text-xs text-gray-600 relative z-10">
                        <div>
                            <p>This is a computer generated invoice and does not require a physical signature.</p>
                            <p className="mt-1">Supply Type: {supplyType}</p>
                        </div>
                        <div className="text-right">
                            <p className="font-bold text-gray-500">Skyprime Hospitality</p>
                            <p>Thank you for your business.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Print Styles injected globally */}
            <style dangerouslySetInnerHTML={{__html: `
                @media print {
                    @page { size: A4; margin: 0; }
                    body { 
                        background: #000 !important; 
                        -webkit-print-color-adjust: exact !important; 
                        print-color-adjust: exact !important;
                    }
                }
            `}} />
        </div>
    );
}
