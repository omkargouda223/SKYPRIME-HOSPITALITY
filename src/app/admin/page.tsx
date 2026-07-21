// src/app/admin/page.tsx
"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { getCurrencySymbol } from "@/lib/utils";
import {
    Calendar,
    LogOut,
    Clock,
    Plane,
    Download,
    Loader2,
    AlertCircle,
    CheckCircle,
    Mail,
    Image as ImageIcon,
    UploadCloud,
    Trash2,
    X,
    DollarSign
} from "lucide-react";
import AdminPricingTab from "@/components/AdminPricingTab";

interface Booking {
    id: string;
    booking_reference: string;
    user_id: string;
    service_id: string;
    airport_code: string;
    travel_date: string;
    passengers: number;
    passport_number?: string;
    flight_number?: string;
    status: string;
    payment_status: string;
    total_amount: number;
    currency: string;
    created_at: string;
}

interface Contact {
    id: string;
    name: string;
    email: string;
    service_interest: string;
    message: string;
    is_read: boolean;
    created_at: string;
}

interface Poster {
    id: string;
    title: string;
    image_filename: string;
    is_active: boolean;
    created_at: string;
}

interface Stats {
    active_bookings: number;
    revenue: number;
    revenue_inr: number;
    revenue_usd: number;
    pending_tasks: number;
}

export default function AdminDashboard() {
    const [mounted, setMounted] = useState(false);
    const [bookings, setBookings] = useState<Booking[]>([]);
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [posters, setPosters] = useState<Poster[]>([]);
    const [activeTab, setActiveTab] = useState<"bookings" | "contacts" | "dynamic" | "pricing">("bookings");
    const [stats, setStats] = useState<Stats>({ active_bookings: 0, revenue: 0, revenue_inr: 0, revenue_usd: 0, pending_tasks: 0 });
    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadFiles, setUploadFiles] = useState<File[] | null>(null);
    const [showTitleModal, setShowTitleModal] = useState(false);
    const [posterTitle, setPosterTitle] = useState("");
    const [posterToDelete, setPosterToDelete] = useState<string | null>(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [modalMessage, setModalMessage] = useState("");
    const [modalType, setModalType] = useState<"success" | "error">("error");
    const [error, setError] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);
    const exportTimerRef = React.useRef<NodeJS.Timeout | null>(null);
    const router = useRouter();

    React.useEffect(() => {
        return () => {
            if (exportTimerRef.current) clearTimeout(exportTimerRef.current);
        };
    }, []);

    useEffect(() => {
        const fetchData = async () => {
            if (!localStorage.getItem("isLoggedIn")) {
                router.push("/login?redirect=/admin");
                return;
            }

            try {
                const opts = { credentials: "include" as const };

                // Verify admin role
                const userRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/me`, opts);
                if (userRes.status === 401) {
                    localStorage.removeItem("isLoggedIn");
                    router.push("/login?redirect=/admin");
                    return;
                }
                if (!userRes.ok) {
                    router.push("/login");
                    return;
                }
                const userData = await userRes.json();
                if (userData.role !== "admin") {
                    router.push("/");
                    return;
                }

                // Fetch Data Concurrently
                const [statsRes, bookingsRes, contactsRes, postersRes] = await Promise.all([
                    fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/stats`, opts),
                    fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/bookings`, opts),
                    fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/contacts`, opts),
                    fetch(`${process.env.NEXT_PUBLIC_API_URL}/posters/admin`, opts)
                ]);

                if (statsRes.ok) setStats(await statsRes.json());
                if (bookingsRes.ok) setBookings(await bookingsRes.json());
                if (contactsRes.ok) setContacts(await contactsRes.json());
                if (postersRes.ok) setPosters(await postersRes.json());

            } catch (err) {
                console.error("Failed to fetch admin data", err);
                setError("Failed to load dashboard data.");
            } finally {
                setIsLoading(false);
            }
        };

        setMounted(true);
        fetchData();
    }, [router]);

    const handleUpdateStatus = async (bookingId: string, newStatus: string) => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/bookings/${bookingId}/status`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({ status: newStatus }),
            });

            if (response.ok) {
                // Refresh data
                setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));
            } else {
                setModalType("error");
                setModalMessage("Failed to update status from server.");
            }
        } catch (err) {
            console.error("Failed to update status", err);
            setModalType("error");
            setModalMessage("Network error updating status.");
        }
    };

    const handleExport = async () => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/export/bookings`, {
                credentials: "include"
            });
            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `bookings_report_${new Date().toISOString().split('T')[0]}.xlsx`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                exportTimerRef.current = setTimeout(() => window.URL.revokeObjectURL(url), 10000);
            } else {
                setModalType("error");
                setModalMessage("Failed to export bookings.");
            }
        } catch (err) {
            console.error("Export failed", err);
            setModalType("error");
            setModalMessage("Network error exporting bookings.");
        }
    };

    const handleUploadPosterSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;
        
        const files = Array.from(e.target.files);
        setUploadFiles(files);
        setPosterTitle(""); // Do not hardcode title // Default title
        setShowTitleModal(true);
        e.target.value = ""; // Reset input
    };

    const processUpload = async () => {
        if (!uploadFiles || uploadFiles.length === 0) return;
        
        const files = uploadFiles;
        const title = posterTitle || "Promotion";
        setShowTitleModal(false);
        setUploadFiles(null);
        
        setIsUploading(true);
        let successCount = 0;
        const newUploadedPosters: Poster[] = [];

        try {
            const uploadPromises = files.map(async (file, index) => {
                const formData = new FormData();
                formData.append("title", files.length > 1 ? `${title} ${index + 1}` : title);
                formData.append("file", file);

                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/posters`, {
                    method: "POST",
                    credentials: "include",
                    body: formData
                });

                if (res.ok) {
                    const newPoster = await res.json();
                    newUploadedPosters.push(newPoster);
                    successCount++;
                }
            });

            await Promise.all(uploadPromises);

            if (newUploadedPosters.length > 0) {
                setPosters(prev => [...newUploadedPosters, ...prev]);
            }
            
            if (successCount < files.length) {
                setModalType("error");
                setModalMessage(`Uploaded ${successCount} out of ${files.length} images successfully. Some failed.`);
            } else {
                setModalType("success");
                setModalMessage(`Uploaded ${successCount} images successfully.`);
            }
        } catch (err) {
            console.error("Upload error", err);
            setModalType("error");
            setModalMessage("An error occurred during upload.");
        } finally {
            setIsUploading(false);
        }
    };

    const initiateDeletePoster = (posterId: string) => {
        setPosterToDelete(posterId);
        setShowDeleteModal(true);
    };

    const confirmDeletePoster = async () => {
        if (!posterToDelete) return;
        setIsDeleting(true);
        
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/posters/${posterToDelete}`, {
                method: "DELETE",
                credentials: "include"
            });
            if (res.ok) {
                setPosters(prev => prev.filter(p => p.id !== posterToDelete));
                setModalType("success");
                setModalMessage("Poster deleted successfully.");
            } else {
                setModalType("error");
                setModalMessage("Failed to delete poster.");
            }
        } catch (err) {
            console.error("Delete error", err);
            setModalType("error");
            setModalMessage("Something went wrong while deleting.");
        } finally {
            setIsDeleting(false);
            setShowDeleteModal(false);
            setPosterToDelete(null);
        }
    };

    const handleLogout = async () => {
        try {
            await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/logout`, {
                method: "POST",
                credentials: "include",
            });
        } catch {
            // Ignore network errors on logout; still clear local state.
        }
        localStorage.removeItem("isLoggedIn");
        window.dispatchEvent(new Event("storage"));
        router.push("/login");
    };

    if (!mounted) return <div className="min-h-screen bg-neutral-900" />;

    return (
        <div className="min-h-screen bg-neutral-950 text-white flex flex-col">

            {/* Header / Top Nav */}
            <nav className="w-full border-b border-white/5 bg-black/50 backdrop-blur-md p-6 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="bg-yellow-500 p-2 rounded-lg">
                        <Plane className="w-5 h-5 text-black" />
                    </div>
                    <h2 className="text-xl font-bold tracking-tight">
                        Skyprime <span className="text-yellow-500">Admin Portal</span>
                    </h2>
                </div>
                <button 
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full hover:bg-red-500/20 transition text-sm font-bold"
                >
                    <LogOut className="w-4 h-4" /> Logout
                </button>
            </nav>

            <main className="flex-1 p-6 md:p-12 max-w-7xl mx-auto w-full">

                {isLoading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="w-10 h-10 text-yellow-500 animate-spin" />
                    </div>
                ) : error ? (
                    <div className="bg-red-500/10 border border-red-500/20 p-8 rounded-3xl text-center">
                        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                        <h3 className="text-xl font-bold mb-2">Error</h3>
                        <p className="text-neutral-400">{error}</p>
                    </div>
                ) : (
                    <>
                        {/* Stats Header */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                            <div className="p-8 bg-neutral-900 border border-white/10 rounded-3xl">
                                <p className="text-neutral-500 text-xs font-bold uppercase tracking-widest mb-2">Active Bookings</p>
                                <h3 className="text-4xl font-bold">{stats.active_bookings}</h3>
                            </div>
                            <div className="p-8 bg-neutral-900 border border-white/10 rounded-3xl">
                                <p className="text-neutral-500 text-xs font-bold uppercase tracking-widest mb-2">Today&apos;s Revenue</p>
                                <h3 className="text-4xl font-bold text-green-500">{getCurrencySymbol('INR')}{stats.revenue_inr?.toLocaleString() || 0} / ${stats.revenue_usd?.toLocaleString() || 0}</h3>
                            </div>
                            <div className="p-8 bg-neutral-900 border border-white/10 rounded-3xl">
                                <p className="text-neutral-500 text-xs font-bold uppercase tracking-widest mb-2">Pending Tasks</p>
                                <h3 className="text-4xl font-bold text-yellow-500">{stats.pending_tasks.toString().padStart(2, '0')}</h3>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="flex gap-4 mb-8">
                            <button 
                                onClick={() => setActiveTab("bookings")}
                                className={`px-6 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === "bookings" ? "bg-yellow-500 text-black" : "bg-white/5 text-neutral-400 hover:bg-white/10"}`}
                            >
                                Bookings
                            </button>
                            <button 
                                onClick={() => setActiveTab("contacts")}
                                className={`px-6 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === "contacts" ? "bg-yellow-500 text-black" : "bg-white/5 text-neutral-400 hover:bg-white/10"}`}
                            >
                                Contact Inquiries
                            </button>
                            <button 
                                onClick={() => setActiveTab("dynamic")}
                                className={`px-6 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === "dynamic" ? "bg-yellow-500 text-black" : "bg-white/5 text-neutral-400 hover:bg-white/10"}`}
                            >
                                Dynamic Management
                            </button>
                            <button
                                onClick={() => setActiveTab("pricing")}
                                className={`px-6 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === "pricing" ? "bg-yellow-500 text-black" : "bg-white/5 text-neutral-400 hover:bg-white/10"}`}
                            >
                                <div className="flex items-center gap-2">
                                    <DollarSign className="w-4 h-4" />
                                    Pricing Config
                                </div>
                            </button>
                        </div>

                        {/* Main Table Container */}
                        <motion.div
                            key={activeTab}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-neutral-900 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl"
                        >
                            {activeTab === "bookings" ? (
                                <>
                                    <div className="p-8 border-b border-white/5 flex justify-between items-center">
                                        <h3 className="text-xl font-bold flex items-center gap-2">
                                            <Calendar className="w-5 h-5 text-yellow-500" /> Recent Booking Traffic
                                        </h3>
                                        <button 
                                            onClick={handleExport}
                                            className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition text-sm font-bold"
                                        >
                                            <Download className="w-4 h-4" /> Export Excel
                                        </button>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-white/5 text-neutral-400 text-[10px] uppercase tracking-[0.2em]">
                                                    <th className="p-6">Reference</th>
                                                    <th className="p-6">Airport</th>
                                                    <th className="p-6">Passport</th>
                                                    <th className="p-6">Flight</th>
                                                    <th className="p-6 text-center">Travel Date</th>
                                                    <th className="p-6 text-center">Status</th>
                                                    <th className="p-6 text-center">Payment</th>
                                                    <th className="p-6 text-right">Amount</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                                {bookings.map((book, i) => (
                                                    <tr key={book.id} className="hover:bg-white/5 transition-colors group">
                                                        <td className="p-6">
                                                            <p className="font-bold text-white group-hover:text-yellow-500 transition-colors">{book.booking_reference}</p>
                                                        </td>
                                                        <td className="p-6 text-neutral-400 text-sm font-medium">{book.airport_code}</td>
                                                        <td className="p-6 text-neutral-400 text-xs font-mono">{book.passport_number || "N/A"}</td>
                                                        <td className="p-6 text-neutral-300 text-xs font-bold uppercase tracking-widest">{book.flight_number || "N/A"}</td>
                                                        <td className="p-6">
                                                            <div className="flex items-center justify-center gap-2 text-xs font-mono text-neutral-300 bg-black/40 py-1.5 rounded-full border border-white/5">
                                                                <Clock className="w-3 h-3 text-yellow-500" /> {new Date(book.travel_date).toLocaleDateString()}
                                                            </div>
                                                        </td>
                                                        <td className="p-6 text-center">
                                                            <label htmlFor={`status-${book.id}`} className="sr-only">Update Status for {book.booking_reference}</label>
                                                            <select 
                                                                id={`status-${book.id}`}
                                                                value={book.status}
                                                                onChange={(e) => handleUpdateStatus(book.id, e.target.value)}
                                                                className={`bg-black/40 border border-white/10 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-tighter outline-none cursor-pointer ${
                                                                    book.status === 'confirmed' ? 'text-green-400' : 
                                                                    book.status === 'cancelled' ? 'text-red-400' : 'text-yellow-400'
                                                                }`}
                                                            >
                                                                <option value="pending">Pending</option>
                                                                <option value="confirmed">Confirmed</option>
                                                                <option value="cancelled">Cancelled</option>
                                                                <option value="completed">Completed</option>
                                                            </select>
                                                        </td>
                                                        <td className="p-6 text-center">
                                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                                                                book.payment_status === 'paid' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'
                                                            }`}>
                                                                {book.payment_status}
                                                            </span>
                                                        </td>
                                                        <td className="p-6 text-right font-black text-white">
                                                            {getCurrencySymbol(book.currency)}{book.total_amount.toLocaleString()}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            ) : activeTab === "contacts" ? (
                                <>
                                    <div className="p-8 border-b border-white/5">
                                        <h3 className="text-xl font-bold flex items-center gap-2">
                                            <Mail className="w-5 h-5 text-yellow-500" /> Contact Inquiries
                                        </h3>
                                    </div>

                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse">
                                            <thead>
                                                <tr className="bg-white/5 text-neutral-400 text-[10px] uppercase tracking-[0.2em]">
                                                    <th className="p-6">Date</th>
                                                    <th className="p-6">Name</th>
                                                    <th className="p-6">Email</th>
                                                    <th className="p-6">Service</th>
                                                    <th className="p-6">Message</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-white/5">
                                                {contacts.map((contact, i) => (
                                                    <tr key={contact.id} className="hover:bg-white/5 transition-colors">
                                                        <td className="p-6 text-neutral-400 text-xs">
                                                            {new Date(contact.created_at).toLocaleDateString()}
                                                        </td>
                                                        <td className="p-6 font-bold text-white">{contact.name}</td>
                                                        <td className="p-6 text-neutral-400 text-sm">{contact.email}</td>
                                                        <td className="p-6">
                                                            <span className="px-3 py-1 bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 rounded-full text-[10px] font-bold uppercase tracking-widest">
                                                                {contact.service_interest}
                                                            </span>
                                                        </td>
                                                        <td className="p-6 text-neutral-400 text-sm max-w-md truncate">
                                                            {contact.message}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </>
                            ) : activeTab === "dynamic" ? (
                                <>
                                    <div className="p-8 border-b border-white/5 flex justify-between items-center">
                                        <h3 className="text-xl font-bold flex items-center gap-2">
                                            <ImageIcon className="w-5 h-5 text-yellow-500" /> Promotional Posters
                                        </h3>
                                        <label htmlFor="posterUpload" className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-black rounded-xl hover:bg-yellow-400 transition text-sm font-bold cursor-pointer">
                                            {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                                            {isUploading ? "Uploading..." : "Upload Poster"}
                                            <input id="posterUpload" type="file" accept="image/*" multiple className="hidden" onChange={handleUploadPosterSelection} disabled={isUploading} />
                                        </label>
                                    </div>
                                    <div className="p-8">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                                            {posters.map(poster => (
                                                <div key={poster.id} className="group relative bg-black/40 border border-white/10 rounded-2xl overflow-hidden shadow-lg">
                                                    <div className="relative w-full h-48">
                                                        <Image src={`/posters/${poster.image_filename}`} alt={poster.title} fill className="object-cover opacity-80 group-hover:opacity-100 transition-opacity" />
                                                    </div>
                                                    <div className="p-4 flex justify-between items-center bg-neutral-900 border-t border-white/10">
                                                        <div>
                                                            <p className="font-bold text-sm text-white">{poster.title}</p>
                                                            <p className="text-[10px] text-neutral-500 uppercase tracking-widest">{new Date(poster.created_at).toLocaleDateString()}</p>
                                                        </div>
                                                        <button 
                                                            onClick={() => initiateDeletePoster(poster.id)}
                                                            className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-colors"
                                                            title="Permanently Delete"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                            {posters.length === 0 && (
                                                <div className="col-span-full py-12 text-center text-neutral-500 border-2 border-dashed border-white/5 rounded-2xl">
                                                    <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-20" />
                                                    <p className="font-bold">No posters uploaded yet.</p>
                                                    <p className="text-xs mt-1">Upload a poster to display it on the public Promotions page.</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </>
                            ) : activeTab === "pricing" ? (
                                <AdminPricingTab />
                            ) : null}
                        </motion.div>
                    </>
                )}
            </main>

            {/* Custom Poster Title Modal */}
            <AnimatePresence>
                {showTitleModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="relative bg-neutral-900 border border-white/10 rounded-2xl p-8 max-w-md w-full shadow-2xl"
                        >
                            <button aria-label="Close" onClick={() => { setShowTitleModal(false); setUploadFiles(null); }} className="absolute top-4 right-4 p-2 bg-neutral-900 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                            
                            <div className="w-12 h-12 bg-yellow-500/10 text-yellow-500 rounded-full flex items-center justify-center mb-6">
                                <ImageIcon className="w-6 h-6" />
                            </div>

                            <h3 className="text-2xl font-bold mb-2 text-white">Name Your Posters</h3>
                            <p className="text-neutral-400 text-sm mb-6">
                                You are uploading <span className="font-bold text-white">{uploadFiles?.length}</span> image(s). Give them a general title (e.g., Summer Sale).
                            </p>

                            <label htmlFor="posterTitle" className="sr-only">Poster Title</label>
                            <input 
                                type="text" 
                                id="posterTitle"
                                value={posterTitle} 
                                onChange={(e) => setPosterTitle(e.target.value)}
                                className="w-full bg-black/50 border border-white/10 rounded-xl p-4 text-white focus:border-yellow-500 outline-none transition mb-6"
                                placeholder="Enter title..."
                                autoFocus
                            />

                            <button
                                onClick={processUpload}
                                className="w-full py-4 bg-yellow-500 text-black font-bold rounded-xl hover:bg-yellow-400 transition-colors active:scale-95 flex justify-center items-center gap-2"
                            >
                                <UploadCloud className="w-5 h-5" /> Start Upload
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Custom Delete Confirmation Modal */}
            <AnimatePresence>
                {showDeleteModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="relative bg-neutral-900 border border-white/10 rounded-2xl p-8 max-w-sm w-full shadow-2xl text-center">
                            <button aria-label="Close" onClick={() => { setShowDeleteModal(false); setPosterToDelete(null); }} className="absolute top-4 right-4 p-2 bg-neutral-900 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Trash2 className="w-8 h-8" />
                            </div>

                            <h3 className="text-2xl font-bold mb-2 text-white">Delete Poster?</h3>
                            <p className="text-neutral-400 text-sm mb-8">
                                Are you absolutely sure you want to permanently delete this promotional poster? This action cannot be undone.
                            </p>

                            <div className="flex gap-4 w-full">
                                <button onClick={() => { setShowDeleteModal(false); setPosterToDelete(null); }} disabled={isDeleting} className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold transition-colors disabled:opacity-50">Cancel</button>
                                <button onClick={confirmDeletePoster} disabled={isDeleting} className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold transition-colors shadow-[0_0_20px_rgba(239,68,68,0.3)] disabled:opacity-50">
                                    {isDeleting ? "Deleting..." : "Yes, Delete"}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Custom Alert Modal */}
            <AnimatePresence>
                {modalMessage && (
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
                            className={`bg-neutral-900 border ${modalType === 'success' ? 'border-green-500/30' : 'border-red-500/30'} p-8 rounded-3xl max-w-md w-full relative shadow-[0_0_50px_rgba(0,0,0,0.5)] text-center`}
                        >
                            <button
                                onClick={() => setModalMessage("")}
                                className="absolute top-4 right-4 text-neutral-500 hover:text-white transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                            <div className={`w-16 h-16 ${modalType === 'success' ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'} rounded-full flex items-center justify-center mx-auto mb-6`}>
                                {modalType === 'success' ? <CheckCircle className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
                            </div>

                            <h3 className="text-2xl font-bold mb-2 text-white">
                                {modalType === 'success' ? 'Success' : 'Notice'}
                            </h3>
                            <p className="text-neutral-400 text-sm mb-8">
                                {modalMessage}
                            </p>

                            <button
                                onClick={() => setModalMessage("")}
                                className="w-full py-4 bg-white/10 text-white font-bold rounded-xl hover:bg-white/20 transition-colors"
                            >
                                Dismiss
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}