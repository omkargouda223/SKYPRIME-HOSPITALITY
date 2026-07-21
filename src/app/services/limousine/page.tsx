"use client";

import React, { useState, useEffect, Suspense } from "react";
import Navbar from "@/components/Navbar";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, Users, Info, ChevronLeft, AlertCircle, X } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { getCurrencySymbol } from "@/lib/utils";

interface PricingItem { name: string; price: number; currency?: string }
interface PricingData { vehicles: PricingItem[]; zones: PricingItem[] }

// Descriptive copy is static; prices come from the API (single source of truth).
const VEHICLE_META: Record<string, { description: string; capacity: string; image: string }> = {
    "Business Sedan": { description: "Luxury sedans like Toyota Camry or BMW 5 Series. Perfect for 1-3 passengers.", capacity: "3 Pax", image: "/Limosien.png" },
    "Executive SUV": { description: "High-clearance luxury like Toyota Fortuner or Audi Q7. Ideal for extra luggage.", capacity: "5 Pax", image: "/Limosien.png" },
    "Ultra-Premium Van": { description: "Maximum space and luxury. Mercedes V-Class or Kia Carnival. Best for groups.", capacity: "7 Pax", image: "/Limosien.png" },
};

function LimousineContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const serviceId = searchParams.get("service_id");
    const serviceName = searchParams.get("service") || "Limousine Transfer";
    const serviceBasePrice = parseFloat(searchParams.get("base_price") || "0");

    const [selectedZone, setSelectedZone] = useState("Zone A (City Center)");
    const [pricing, setPricing] = useState<PricingData | null>(null);
    const [errorModal, setErrorModal] = useState("");

    useEffect(() => {
        const fetchPricing = (airportCode: string) => {
            fetch(`${process.env.NEXT_PUBLIC_API_URL}/pricing/${airportCode ? `?airport_code=${airportCode}` : ""}`)
                .then(res => res.ok ? res.json() : null)
                .then(data => { if (data) setPricing(data); })
                .catch(err => console.error("Failed to fetch pricing:", err));
        };

        const airport = localStorage.getItem("selectedAirport") || "";
        fetchPricing(airport);

        const handleAirportChange = () => {
            const updatedAirport = localStorage.getItem("selectedAirport") || "";
            fetchPricing(updatedAirport);
        };

        window.addEventListener("airportChange", handleAirportChange);
        return () => window.removeEventListener("airportChange", handleAirportChange);
    }, []);

    const vehicles = (pricing?.vehicles ?? []).map(v => ({
        name: v.name,
        description: VEHICLE_META[v.name]?.description ?? "",
        capacity: VEHICLE_META[v.name]?.capacity ?? "",
        basePrice: v.price,
        currency: v.currency,
        image: VEHICLE_META[v.name]?.image ?? "/Limosien.png",
    }));

    const zones = (pricing?.zones ?? []).map(z => ({ name: z.name, surcharge: z.price, currency: z.currency }));

    const calculatePrice = (base: number) => {
        const zone = zones.find(z => z.name === selectedZone);
        return serviceBasePrice + base + (zone?.surcharge || 0);
    };

    const confirmVehicleSelection = (vehicleName: string, finalPrice: number, vehicleCurrency: string = "INR") => {
        if (!serviceId) {
            setErrorModal("Service ID is missing. Please go back and select the service again.");
            return;
        }
        router.push(`/booking?service_id=${serviceId}&service=${encodeURIComponent(serviceName)}&vehicle=${encodeURIComponent(vehicleName)}&price=${finalPrice}&zone=${encodeURIComponent(selectedZone)}&currency=${encodeURIComponent(vehicleCurrency)}`);
    };

    return (
        <main className="min-h-screen bg-neutral-950 text-white pb-20 relative">
            <Navbar />
            <div className="pt-24 px-6 max-w-7xl mx-auto">
                <button 
                    onClick={() => router.back()} 
                    className="flex items-center gap-2 text-neutral-400 hover:text-white mb-8 transition-colors"
                >
                    <ChevronLeft className="w-5 h-5" />
                    Back to Services
                </button>

                <div className="text-center mb-16">
                    <motion.h1
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-300 to-gray-500 mb-4"
                    >
                        Select Your Vehicle
                    </motion.h1>
                    <p className="text-gray-400 text-lg">Choose the luxury tier that suits your journey.</p>
                </div>

                <div className="bg-neutral-900 border border-white/10 rounded-[3rem] p-8 md:p-12 shadow-2xl">
                    <div className="mb-12">
                        <label className="text-sm font-bold uppercase tracking-widest text-neutral-500 mb-6 block">Select Destination Zone</label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {zones.map((zone) => (
                                <button
                                    key={zone.name}
                                    onClick={() => setSelectedZone(zone.name)}
                                    className={`p-6 rounded-2xl border transition-all text-left ${
                                        selectedZone === zone.name 
                                        ? "bg-yellow-500 border-yellow-400 text-black shadow-[0_0_20px_rgba(234,179,8,0.3)]" 
                                        : "bg-white/5 border-white/10 text-neutral-400 hover:border-white/20"
                                    }`}
                                >
                                    <div className="flex items-center gap-3 mb-2">
                                        <MapPin className={`w-5 h-5 ${selectedZone === zone.name ? "text-black" : "text-yellow-500"}`} />
                                        <span className="font-bold text-lg">{zone.name}</span>
                                    </div>
                                    <p className={`text-xs ${selectedZone === zone.name ? "text-neutral-900 font-bold" : "text-neutral-500"}`}>
                                        Additional {getCurrencySymbol(zone.currency)}{zone.surcharge} surcharge
                                    </p>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {vehicles.map((v) => {
                            const price = calculatePrice(v.basePrice);
                            return (
                                <motion.div
                                    key={v.name}
                                    whileHover={{ y: -5 }}
                                    className="bg-black/40 border border-white/10 rounded-[2rem] overflow-hidden flex flex-col group hover:border-yellow-500/50 transition-all"
                                >
                                    <div className="h-56 relative bg-neutral-800">
                                        <Image src={v.image} alt={v.name} fill className="object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                                        <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10 text-xs font-bold text-white flex items-center gap-2">
                                            <Users className="w-4 h-4 text-yellow-500" /> {v.capacity}
                                        </div>
                                    </div>
                                    <div className="p-8 flex flex-col flex-grow">
                                        <h4 className="text-2xl font-bold mb-3">{v.name}</h4>
                                        <p className="text-neutral-500 text-sm leading-relaxed mb-8 flex-grow">{v.description}</p>
                                        
                                        <div className="flex items-end justify-between mt-auto pt-6 border-t border-white/5">
                                            <div>
                                                <p className="text-xs text-neutral-500 font-bold uppercase tracking-widest mb-1">Fixed Price</p>
                                                <span className="text-3xl font-black text-white">{getCurrencySymbol(v.currency)}{price.toLocaleString()}</span>
                                            </div>
                                            <button 
                                                onClick={() => confirmVehicleSelection(v.name, price, v.currency || "INR")}
                                                className="px-6 py-3 bg-yellow-500 text-black text-sm font-bold rounded-xl hover:bg-yellow-400 transition-colors"
                                            >
                                                Select
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                    
                    <div className="mt-12 p-6 bg-white/5 border border-white/5 rounded-2xl text-center">
                        <p className="text-sm text-neutral-400 font-medium flex items-center justify-center gap-2">
                            <Info className="w-4 h-4 text-yellow-500" /> Transparent pricing based on destination zone. No hidden surcharges.
                        </p>
                    </div>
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

export default function LimousinePage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-neutral-950 flex items-center justify-center text-white">Loading...</div>}>
            <LimousineContent />
        </Suspense>
    );
}
