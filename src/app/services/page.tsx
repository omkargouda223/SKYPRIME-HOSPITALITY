"use client";
import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { motion } from "framer-motion";
import { Check, Plane, Car, Coffee, Bed, Loader2, MapPin, Users, Info } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { getCurrencySymbol } from "@/lib/utils";

// Icon mapping helper
const IconMap: Record<string, React.ReactNode> = {
    "Plane": <Plane className="w-8 h-8 text-yellow-400" />,
    "Car": <Car className="w-8 h-8 text-yellow-500" />,
    "Coffee": <Coffee className="w-8 h-8 text-emerald-400" />,
    "Bed": <Bed className="w-8 h-8 text-purple-400" />,
};

interface Service {
    id: string;
    name: string;
    description: string;
    price: number;
    dynamic_price?: number;
    currency: string;
    image_url: string;
    icon: string;
    color_theme: string;
    features: { feature_text: string }[];
}

// Prices come from the API (single source of truth). The descriptive content
// below is static presentation copy, merged with the fetched prices by name.
interface PricingItem {
    name: string;
    price: number;
    currency?: string;
    variant?: string | null;
}
interface PricingData {
    vehicles: PricingItem[];
    zones: PricingItem[];
    packages: Record<string, PricingItem[]>;
}

const VEHICLE_META: Record<string, { description: string; capacity: string; image: string }> = {
    "Business Sedan": { description: "Luxury sedans like Toyota Camry or BMW 5 Series. Perfect for 1-3 passengers.", capacity: "3 Pax", image: "/Limosien.png" },
    "Executive SUV": { description: "High-clearance luxury like Toyota Fortuner or Audi Q7. Ideal for extra luggage.", capacity: "5 Pax", image: "/Transit.png" },
    "Ultra-Premium Van": { description: "Maximum space and luxury. Mercedes V-Class or Kia Carnival. Best for groups.", capacity: "7 Pax", image: "/MeetandGreet.png" },
};

export default function ServicesPage() {
    const router = useRouter();
    const [services, setServices] = useState<Service[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedAirport, setSelectedAirport] = useState("");

    // Dynamic state
    const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
    const [selectedServiceName, setSelectedServiceName] = useState<string | null>(null);
    const [selectedZone, setSelectedZone] = useState("");
    const [mgTravelType, setMgTravelType] = useState<"domestic" | "international" | "transit">("domestic");
    const [pricing, setPricing] = useState<PricingData | null>(null);

    // Limousine data — prices from the API, descriptive copy from static metadata.
    const vehicles = (pricing?.vehicles ?? []).map(v => ({
        name: v.name,
        description: VEHICLE_META[v.name]?.description ?? "",
        capacity: VEHICLE_META[v.name]?.capacity ?? "",
        basePrice: v.price,
        currency: v.currency,
        image: VEHICLE_META[v.name]?.image ?? "/Limosien.png",
    }));

    const zones = (pricing?.zones ?? []).map(z => ({ name: z.name, surcharge: z.price }));

    useEffect(() => {
        if (zones.length > 0 && !selectedZone) {
            setSelectedZone(zones[0].name);
        }
    }, [pricing, selectedZone]);

    // Meet & Greet packages grouped by travel type — prices from the API.
    const buildPackages = (variant: string) => {
        const pkgs = pricing?.packages?.[variant] || [];
        return pkgs.map(p => ({
            name: p.name,
            price: p.price,
            currency: p.currency,
            features: [
                "Dedicated host at curbside/gate",
                "Fast-track immigration",
                "Porter assistance",
                "Buggy transfer (if available)"
            ]
        }));
    };
    const meetAndGreetPackages = {
        domestic: buildPackages("domestic"),
        international: buildPackages("international"),
        transit: buildPackages("transit"),
    };

    const calculatePrice = (base: number) => {
        const zone = zones.find(z => z.name === selectedZone);
        const selService = services.find(s => s.id === selectedServiceId);
        const serviceBasePrice = selService ? (selService.dynamic_price || selService.price || 0) : 0;
        return serviceBasePrice + base + (zone?.surcharge || 0);
    };

    const confirmSelection = (itemName: string, finalPrice: number, categoryInfo: string, currency: string = "INR") => {
        if (!selectedServiceId) return;
        router.push(`/booking?service_id=${selectedServiceId}&service=${encodeURIComponent(selectedServiceName || "Premium Service")}&vehicle=${encodeURIComponent(itemName)}&price=${finalPrice}&zone=${encodeURIComponent(categoryInfo)}&currency=${encodeURIComponent(currency)}`);
    };

    useEffect(() => {
        const fetchServices = async (airportCode?: string) => {
            setIsLoading(true);
            try {
                const url = airportCode 
                    ? `${process.env.NEXT_PUBLIC_API_URL}/services/?airport_code=${airportCode}`
                    : `${process.env.NEXT_PUBLIC_API_URL}/services/`;
                const response = await fetch(url);
                if (response.ok) {
                    const data = await response.json();
                    setServices(data);
                }
            } catch (error) {
                console.error("Failed to fetch services:", error);
            } finally {
                setIsLoading(false);
            }
        };

        const fetchPricing = (airportCode: string) => {
            fetch(`${process.env.NEXT_PUBLIC_API_URL}/pricing/${airportCode ? `?airport_code=${airportCode}` : ""}`)
                .then(res => res.ok ? res.json() : null)
                .then(data => { if (data) setPricing(data); })
                .catch(err => console.error("Failed to fetch pricing:", err));
        };

        const airport = localStorage.getItem("selectedAirport") || "";
        setSelectedAirport(airport);
        fetchServices(airport);
        fetchPricing(airport);

        const handleAirportChange = () => {
            const updatedAirport = localStorage.getItem("selectedAirport") || "";
            setSelectedAirport(updatedAirport);
            fetchServices(updatedAirport);
            fetchPricing(updatedAirport);
        };

        window.addEventListener("airportChange", handleAirportChange);
        return () => window.removeEventListener("airportChange", handleAirportChange);
    }, []);

    const handleServiceSelect = (serviceId: string, serviceName: string) => {
        if (selectedServiceId === serviceId) {
            setSelectedServiceId(null);
            setSelectedServiceName(null);
        } else {
            setSelectedServiceId(serviceId);
            setSelectedServiceName(serviceName);
        }
    };

    return (
        <main className="min-h-screen bg-neutral-950 text-white pb-20 relative">
            <Navbar />

            <div className="pt-24 px-6 max-w-7xl mx-auto">
                <div className="text-center mb-16">
                    <motion.h1
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-4xl md:text-6xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-300 to-gray-500"
                    >
                        Premium Airport Services
                    </motion.h1>
                    <p className="text-gray-400 mt-4 text-lg max-w-2xl mx-auto">
                        Excellence in every detail. Discover our suite of luxury travel solutions designed for global travelers.
                    </p>
                </div>

                {isLoading ? (
                    <div className="flex justify-center items-center py-20">
                        <Loader2 className="w-10 h-10 text-yellow-500 animate-spin" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {services.map((service, index) => {
                            const isSelected = selectedServiceId === service.id;
                            
                            return (
                                <motion.div
                                    key={service.id}
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: index * 0.1 }}
                                    whileHover={{ y: -10 }}
                                    className={`group relative min-h-[600px] md:h-[550px] rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col transition-all cursor-pointer ${
                                        isSelected 
                                        ? "border-2 border-yellow-500 shadow-[0_0_30px_rgba(234,179,8,0.3)] ring-4 ring-yellow-500/20 scale-[1.02]" 
                                        : "border border-white/10 hover:border-white/30"
                                    }`}
                                    onClick={() => handleServiceSelect(service.id, service.name)}
                                >
                                    <div className="absolute inset-0 z-0 transition-transform duration-700 group-hover:scale-110 grayscale-[30%] group-hover:grayscale-0">
                                        <Image
                                            src={service.image_url}
                                            alt={service.name}
                                            fill
                                            className="object-cover"
                                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                            priority={index < 4}
                                            quality={70}
                                        />
                                    </div>

                                    <div className="absolute inset-0 z-10 bg-gradient-to-t from-black via-black/80 to-black/20 group-hover:via-black/70 transition-all duration-300" />

                                    <div className="relative z-20 h-full p-8 flex flex-col flex-grow">
                                        <div className="flex justify-between items-start mb-6">
                                            <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20">
                                                {IconMap[service.icon] || <Plane className="w-8 h-8 text-yellow-400" />}
                                            </div>
                                            <span className="px-3 py-1 bg-white/5 rounded-full text-[10px] font-bold text-yellow-500/80 border border-yellow-500/20 uppercase tracking-widest">
                                                Premium
                                            </span>
                                        </div>

                                        <h3 className="text-3xl font-bold mb-3 group-hover:text-yellow-500 transition-colors">
                                            {service.name}
                                        </h3>
                                        
                                        <div className="flex items-baseline gap-2 mb-4">
                                            <span className="text-2xl font-black text-white">
                                                {getCurrencySymbol(service.currency)}{service.dynamic_price?.toLocaleString() || service.price.toLocaleString()}
                                            </span>
                                            <span className="text-gray-400 text-xs font-bold uppercase tracking-tighter">
                                                {selectedAirport ? `at ${selectedAirport}` : "Starting Price"}
                                            </span>
                                        </div>

                                        <p className="text-gray-300 text-sm mb-6 leading-relaxed">
                                            {service.description}
                                        </p>

                                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 mb-8">
                                            {service.features.map((feat, i) => (
                                                <li key={i} className="flex items-center gap-2 text-white/90 text-xs font-medium">
                                                    <div className="bg-green-500/20 p-1 rounded-full shrink-0">
                                                        <Check className="w-3 h-3 text-green-400" />
                                                    </div>
                                                    {feat.feature_text}
                                                </li>
                                            ))}
                                        </ul>

                                        <div className="mt-auto pt-4 flex items-center justify-center">
                                            <div className={`w-full py-4 rounded-xl font-bold text-center transition-all ${
                                                isSelected 
                                                ? "bg-yellow-500 text-black shadow-xl" 
                                                : "bg-white/10 text-white backdrop-blur-md border border-white/20 group-hover:bg-white/20"
                                            }`}>
                                                {isSelected ? "Selected - Configure Below" : "Select Service"}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                )}

                {/* DYNAMIC SELECTION AREA */}
                {selectedServiceName && selectedServiceId && (
                    <motion.div 
                        initial={{ opacity: 0, y: 50, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className="mt-16"
                    >
                        {selectedServiceName.toLowerCase().includes("limousine") ? (
                            <div className="bg-neutral-900 border border-white/10 rounded-[3rem] p-8 md:p-12 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                                <div className="text-center mb-12">
                                    <h2 className="text-3xl md:text-4xl font-bold mb-4 text-yellow-500">Select Your Vehicle</h2>
                                    <p className="text-neutral-400 text-lg">Choose the luxury tier that suits your journey.</p>
                                </div>

                                <div className="flex justify-center mb-12">
                                    <div className="bg-black/50 p-2 rounded-2xl flex flex-col md:flex-row border border-white/10 w-full max-w-fit gap-2">
                                        {zones.map((zone) => (
                                            <button
                                                key={zone.name}
                                                onClick={() => setSelectedZone(zone.name)}
                                                className={`px-6 py-3 rounded-xl font-bold transition-all whitespace-nowrap flex items-center justify-center gap-2 ${
                                                    selectedZone === zone.name 
                                                    ? "bg-yellow-500 text-black shadow-lg" 
                                                    : "text-neutral-400 hover:text-white hover:bg-white/5"
                                                }`}
                                            >
                                                <MapPin className="w-4 h-4" />
                                                {zone.name.split(" ")[0] + " " + zone.name.split(" ")[1]} {/* Shorten name for toggle */}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <p className="text-center text-sm text-yellow-500/80 font-bold mb-8 uppercase tracking-widest">
                                    Currently Viewing: {selectedZone}
                                </p>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                    {vehicles.map((v) => {
                                        const price = calculatePrice(v.basePrice);
                                        return (
                                            <div
                                                key={v.name}
                                                className="bg-black/40 border border-white/10 rounded-[2rem] p-8 flex flex-col group hover:border-yellow-500/50 transition-all hover:-translate-y-2 hover:shadow-2xl"
                                            >
                                                <div className="text-center mb-6 border-b border-white/10 pb-6 relative">
                                                    <div className="w-32 h-20 mx-auto mb-4 relative rounded-xl overflow-hidden border border-white/10">
                                                        <Image src={v.image} alt={v.name} fill className="object-cover" />
                                                    </div>
                                                    <h4 className="text-xl font-bold text-white mb-2 uppercase tracking-wide group-hover:text-yellow-500 transition-colors">{v.name}</h4>
                                                    <div className="flex items-center justify-center gap-2 text-xs text-yellow-500/80 font-bold uppercase tracking-widest">
                                                        <Users className="w-3 h-3" /> Up to {v.capacity}
                                                    </div>
                                                </div>
                                                
                                                <div className="text-center mb-8">
                                                    <span className="text-4xl font-black text-white">{getCurrencySymbol(v.currency)}{price.toLocaleString()}</span>
                                                    <span className="block text-neutral-500 text-xs font-bold uppercase tracking-widest mt-2">Fixed Fare</span>
                                                </div>

                                                <div className="mb-8 flex-grow text-center">
                                                    <p className="text-sm text-neutral-300 leading-relaxed">{v.description}</p>
                                                </div>
                                                
                                                <button 
                                                    onClick={() => confirmSelection(v.name, price, selectedZone, v.currency || "INR")}
                                                    className="w-full mt-auto py-4 bg-yellow-500 text-black font-bold rounded-xl hover:bg-yellow-400 transition-colors active:scale-95 shadow-lg"
                                                >
                                                    Select Vehicle
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                                
                                <div className="mt-12 pt-6 border-t border-white/5 text-center">
                                    <p className="text-sm text-neutral-500 font-medium flex items-center justify-center gap-2">
                                        <Info className="w-4 h-4 text-neutral-600" /> Transparent pricing based on destination zone. No hidden surcharges.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-neutral-900 border border-white/10 rounded-[3rem] p-8 md:p-12 shadow-[0_0_50px_rgba(0,0,0,0.5)]">
                                <div className="text-center mb-12">
                                    <h2 className="text-3xl md:text-4xl font-bold mb-4 text-yellow-500">Meet & Assist Packages</h2>
                                    <p className="text-neutral-400 text-lg">Travel stress-free. Arrive with confidence.</p>
                                </div>

                                <div className="flex justify-center mb-12">
                                    <div className="bg-black/50 p-2 rounded-2xl inline-flex border border-white/10 overflow-x-auto w-full max-w-fit">
                                        {(["domestic", "international", "transit"] as const).map(type => (
                                            <button
                                                key={type}
                                                onClick={() => setMgTravelType(type)}
                                                className={`px-8 py-3 rounded-xl font-bold capitalize transition-all whitespace-nowrap ${
                                                    mgTravelType === type 
                                                    ? "bg-yellow-500 text-black shadow-lg" 
                                                    : "text-neutral-400 hover:text-white hover:bg-white/5"
                                                }`}
                                            >
                                                {type} Meet & Assist
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                    {meetAndGreetPackages[mgTravelType].map((pkg) => {
                                        const mgService = services.find(s => s.id === selectedServiceId);
                                        const mgBasePrice = mgService ? (mgService.dynamic_price ?? mgService.price) : 0;
                                        const finalPkgPrice = mgBasePrice + pkg.price;
                                        
                                        return (
                                        <div
                                            key={pkg.name}
                                            className="bg-black/40 border border-white/10 rounded-[2rem] p-8 flex flex-col group hover:border-yellow-500/50 transition-all hover:-translate-y-2 hover:shadow-2xl"
                                        >
                                            <div className="text-center mb-8 border-b border-white/10 pb-6">
                                                <div className="w-16 h-16 bg-yellow-500/10 text-yellow-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-yellow-500/20">
                                                    <Plane className="w-8 h-8" />
                                                </div>
                                                <h4 className="text-xl font-bold text-white mb-2 uppercase tracking-wide group-hover:text-yellow-500 transition-colors">{pkg.name}</h4>
                                                <p className="text-xs text-yellow-500/80 font-bold uppercase tracking-widest">{mgTravelType} Package</p>
                                            </div>
                                            
                                            <div className="text-center mb-8">
                                                <span className="text-4xl font-black text-white">{getCurrencySymbol(pkg.currency)}{finalPkgPrice.toLocaleString()}</span>
                                                <span className="block text-neutral-500 text-xs font-bold uppercase tracking-widest mt-2">per Passenger</span>
                                            </div>

                                            <ul className="space-y-4 mb-8 flex-grow">
                                                {pkg.features.map((feat, i) => (
                                                    <li key={i} className="flex items-start gap-3 text-sm text-neutral-300">
                                                        <Check className="w-5 h-5 text-yellow-500 shrink-0" />
                                                        <span className="leading-relaxed">{feat}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                            
                                            <button 
                                                onClick={() => confirmSelection(pkg.name, finalPkgPrice, mgTravelType, pkg.currency || "INR")}
                                                className="w-full mt-auto py-4 bg-yellow-500 text-black font-bold rounded-xl hover:bg-yellow-400 transition-colors active:scale-95 shadow-lg"
                                            >
                                                Select Package
                                            </button>
                                        </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </motion.div>
                )}
            </div>
        </main>
    );
}
