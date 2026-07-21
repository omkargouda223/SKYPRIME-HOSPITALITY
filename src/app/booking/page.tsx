// src/app/booking/page.tsx
"use client";
import React, { useState, useEffect, useRef, Suspense } from "react";
import Navbar from "@/components/Navbar";
import { useSearchParams, useRouter } from "next/navigation";
import { getCurrencySymbol } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { User, Mail, Phone, Plane, Calendar, MapPin, Users, CheckCircle, X, Loader2, Car, AlertCircle } from "lucide-react";

export default function BookingPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center">Loading...</div>}>
            <BookingForm />
        </Suspense>
    );
}

function BookingForm() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const serviceName = searchParams.get("service") || "Meet & Greet Services";
    const serviceId = searchParams.get("service_id");
    
    // Limousine specific data
    const vehicleName = searchParams.get("vehicle");
    const vehiclePrice = searchParams.get("price");
    const zoneName = searchParams.get("zone");
    const currency = searchParams.get("currency") || "INR";

    const initialFormState = {
        fullName: "",
        whatsapp: "",
        email: "",
        travelType: serviceName,
        airport: "",
        date: "",
        passengers: "1",
        passportNumber: "",
        flightNumber: ""
    };

    const [formData, setFormData] = useState(initialFormState);
    const [airports, setAirports] = useState<{ id: string, code: string, city: string }[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showPopup, setShowPopup] = useState(false);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, []);
    const [bookingRef, setBookingRef] = useState("");
    const [errorModal, setErrorModal] = useState("");

    // Initialize data & check for service_id
    useEffect(() => {
        if (!serviceId) {
            router.push("/services");
            return;
        }

        // Auto-fill the airport detected by the navbar, and keep it in sync when the
        // navbar's live location detection resolves/updates (fires "airportChange").
        const applyDetectedAirport = () => {
            const savedAirport = localStorage.getItem("selectedAirport") || "";
            if (savedAirport) {
                setFormData(prev => ({ ...prev, airport: savedAirport }));
            }
        };
        applyDetectedAirport();

        const fetchAirports = async () => {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/airports/`);
                if (response.ok) {
                    const data = await response.json();
                    setAirports(data);
                }
            } catch (error) {
                console.error("Failed to fetch airports:", error);
            }
        };
        fetchAirports();

        window.addEventListener("airportChange", applyDetectedAirport);
        return () => window.removeEventListener("airportChange", applyDetectedAirport);
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        let value = e.target.value;
        if (e.target.name === "flightNumber" || e.target.name === "passportNumber") {
            value = value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
        }
        setFormData(prev => ({ ...prev, [e.target.name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        if (!localStorage.getItem("isLoggedIn")) {
            setIsSubmitting(false);
            router.push("/login?redirect=/booking");
            return;
        }

        if (!serviceId) {
            setErrorModal("Service ID is missing. Please go back to the services page and select a service.");
            setIsSubmitting(false);
            return;
        }

        // Validate Flight Number (e.g., EK502, 6E123)
        const flightRegex = /^[A-Z0-9]{2}\d{1,4}[A-Z]?$/;
        if (!flightRegex.test(formData.flightNumber)) {
            setErrorModal("Please enter a valid Flight Number (e.g., EK502, 6E1234).");
            setIsSubmitting(false);
            return;
        }

        // Validate Passport Number (if provided, must be 6-12 alphanumeric characters)
        if (formData.passportNumber) {
            const passportRegex = /^[A-Z0-9]{6,12}$/;
            if (!passportRegex.test(formData.passportNumber)) {
                setErrorModal("Please enter a valid Passport Number (6 to 12 alphanumeric characters).");
                setIsSubmitting(false);
                return;
            }
        }

        try {
            const totalPassengers = parseInt(formData.passengers);
            
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/bookings/`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                    service_id: serviceId,
                    airport_code: formData.airport,
                    travel_date: formData.date,
                    passengers: totalPassengers,
                    passport_number: formData.passportNumber,
                    flight_number: formData.flightNumber,
                    vehicle_name: vehicleName,
                    zone_name: zoneName,
                    notes: `

${vehicleName ? `Vehicle: ${vehicleName} | Zone: ${zoneName}` : ''}
Contact: ${formData.fullName} (${formData.whatsapp})
`.trim()
                }),
            });

            if (response.ok) {
                const data = await response.json();
                setBookingRef(data.booking_reference);
                setFormData(initialFormState);
                setShowPopup(true);

                // Redirect to payment checkout after a short delay
                timeoutRef.current = setTimeout(() => {
                    router.push(`/payment/${data.id}`);
                }, 2000);
            } else if (response.status === 401) {
                // Cookie is invalid or expired
                setIsSubmitting(false);
                localStorage.removeItem("isLoggedIn");
                router.push("/login?redirect=/booking");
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
                setErrorModal(errorMessage || "Something went wrong. Please try again.");
            }
        } catch (error) {
            console.error("Booking failed", error);
            setErrorModal("Something went wrong. Please check your connection.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="min-h-screen bg-neutral-950 text-white selection:bg-yellow-500 selection:text-black pb-20 relative">
            <Navbar />

            <div className="pt-24 px-6 max-w-4xl mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-8"
                >
                    <span className="text-yellow-500 font-bold tracking-[0.2em] text-xs uppercase">Premium Reservations</span>
                    <h1 className="text-3xl md:text-5xl font-bold mt-2">Secure Your Service</h1>
                    <p className="text-neutral-400 mt-4">You are booking: <span className="text-white font-bold">{formData.travelType}</span></p>
                </motion.div>

                {/* BOOKING SUMMARY (VISIBLE IF VEHICLE SELECTED) */}
                {vehicleName && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="mb-8 p-6 bg-yellow-500/10 border border-yellow-500/20 rounded-3xl flex flex-col md:flex-row justify-between items-center gap-6"
                    >
                        <div className="flex items-center gap-4 text-center md:text-left">
                            <div className="bg-yellow-500 p-3 rounded-2xl">
                                <Car className="w-6 h-6 text-black" />
                            </div>
                            <div>
                                <h3 className="font-bold text-lg text-white">{vehicleName}</h3>
                                <p className="text-xs text-yellow-500 font-bold uppercase tracking-widest">{zoneName}</p>
                            </div>
                        </div>
                        <div className="text-center md:text-right">
                            <p className="text-[10px] text-neutral-500 font-bold uppercase tracking-widest">Fixed Fare</p>
                            <p className="text-2xl font-black text-white">{getCurrencySymbol(currency)}{parseFloat(vehiclePrice || "0").toLocaleString()}</p>
                        </div>
                    </motion.div>
                )}

                <motion.form
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 }}
                    onSubmit={handleSubmit}
                    className="space-y-8"
                >
                    {/* SECTION 1: BASIC CONTACT */}
                    <div className="bg-neutral-900/50 border border-white/10 p-8 rounded-3xl backdrop-blur-sm">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-3">
                            <div className="bg-yellow-500/10 p-2 rounded-lg text-yellow-500"><User className="w-5 h-5" /></div>
                            Section 1: Basic Contact <span className="text-red-500 text-sm ml-2 font-normal">(Mandatory)</span>
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label htmlFor="fullName" className="text-xs font-bold uppercase tracking-widest text-neutral-500">Full Name</label>
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                                    <input
                                        type="text" id="fullName" name="fullName" required
                                        value={formData.fullName}
                                        className="w-full bg-black/40 border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none transition-colors"
                                        placeholder="John Doe"
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label htmlFor="whatsapp" className="text-xs font-bold uppercase tracking-widest text-neutral-500">WhatsApp Number</label>
                                <div className="relative">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                                    <input
                                        type="tel" id="whatsapp" name="whatsapp" required
                                        value={formData.whatsapp}
                                        className="w-full bg-black/40 border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none transition-colors"
                                        placeholder="+91 99999 99999"
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2 md:col-span-2">
                                <label htmlFor="email" className="text-xs font-bold uppercase tracking-widest text-neutral-500">Email Address</label>
                                <div className="relative">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                                    <input
                                        type="email" id="email" name="email" required
                                        value={formData.email}
                                        className="w-full bg-black/40 border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none transition-colors"
                                        placeholder="john@example.com"
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 2: TRAVEL SNAPSHOT */}
                    <div className="bg-neutral-900/50 border border-white/10 p-8 rounded-3xl backdrop-blur-sm">
                        <h2 className="text-xl font-bold mb-6 flex items-center gap-3">
                            <div className="bg-yellow-500/10 p-2 rounded-lg text-yellow-500"><Plane className="w-5 h-5" /></div>
                            Section 2: Travel Snapshot
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label htmlFor="airport" className="text-xs font-bold uppercase tracking-widest text-neutral-500">Airport</label>
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                                    <select
                                        id="airport" name="airport" required
                                        value={formData.airport}
                                        className="w-full bg-black/40 border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none transition-colors appearance-none"
                                        onChange={handleChange}
                                    >
                                        <option value="">Select Airport</option>
                                        {airports.map(ap => (
                                            <option key={ap.id} value={ap.code}>{ap.code} - {ap.city}</option>
                                        ))}
                                    </select>
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-500">▼</div>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label htmlFor="date" className="text-xs font-bold uppercase tracking-widest text-neutral-500">Travel Date</label>
                                <div className="relative">
                                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                                    <input
                                        type="date" id="date" name="date" required
                                        min={new Date().toISOString().split("T")[0]}
                                        value={formData.date}
                                        className="w-full bg-black/40 border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none transition-colors text-white/80"
                                        style={{ colorScheme: "dark" }}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>



                            <div className="space-y-2">
                                <label htmlFor="flightNumber" className="text-xs font-bold uppercase tracking-widest text-neutral-500">Flight Number</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500 font-bold text-xs uppercase">FL#</span>
                                    <input
                                        type="text" id="flightNumber" name="flightNumber" required
                                        value={formData.flightNumber}
                                        className="w-full bg-black/40 border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none transition-colors"
                                        placeholder="e.g. EK502"
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>



                            <div className="space-y-2">
                                <label htmlFor="passengers" className="text-xs font-bold uppercase tracking-widest text-neutral-500">Total Passengers</label>
                                <div className="relative">
                                    <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                                    <input
                                        type="number" id="passengers" name="passengers" min="1" required
                                        value={formData.passengers || ""}
                                        className="w-full bg-black/40 border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none transition-colors"
                                        placeholder="Number of passengers"
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2 md:col-span-2">
                                <label htmlFor="passportNumber" className="text-xs font-bold uppercase tracking-widest text-neutral-500">Passport Number</label>
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
                                    <input
                                        type="text" id="passportNumber" name="passportNumber"
                                        value={formData.passportNumber}
                                        className="w-full bg-black/40 border border-white/10 rounded-xl py-4 pl-12 pr-4 focus:outline-none transition-colors"
                                        placeholder="Passport/ID for security clearance"
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>


                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full py-5 font-black text-lg rounded-xl transition-all shadow-xl flex items-center justify-center gap-2 ${isSubmitting
                                ? "bg-yellow-500/50 text-black/50 cursor-not-allowed"
                                : "bg-yellow-500 text-black hover:bg-yellow-400 active:scale-95"
                            }`}
                    >
                        {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <>Confirm Request <CheckCircle className="w-5 h-5" /></>}
                    </button>
                </motion.form>
            </div>

            {/* SUCCESS POPUP (MODAL) */}
            <AnimatePresence>
                {showPopup && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.9, y: 20 }}
                            className="bg-neutral-900 border border-white/10 p-8 md:p-10 rounded-3xl max-w-md w-full text-center relative shadow-2xl"
                        >
                            <button aria-label="Close" onClick={() => setShowPopup(false)} className="absolute top-4 right-4 p-2 bg-neutral-900 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
                                <X className="w-6 h-6" />
                            </button>

                            <div className="w-20 h-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
                                <CheckCircle className="w-10 h-10" />
                            </div>

                            <h3 className="text-3xl font-bold mb-4 text-white">Request Received!</h3>
                            <p className="text-yellow-500 font-mono text-sm mb-4">Ref: {bookingRef}</p>

                            <p className="text-neutral-400 mb-8 leading-relaxed">
                                Thank you for choosing Skyprime Hospitality. <strong className="text-white">Our team will get back to you shortly through email or WhatsApp.</strong>
                            </p>

                            <button
                                onClick={() => setShowPopup(false)}
                                className="w-full py-4 bg-white text-black font-bold rounded-xl hover:bg-neutral-200 transition-colors active:scale-95"
                            >
                                Done
                            </button>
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
                            <button aria-label="Close" onClick={() => setErrorModal("")} className="absolute top-4 right-4 p-2 bg-neutral-900 rounded-full text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors">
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