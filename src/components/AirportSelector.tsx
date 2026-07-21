"use client";
import React, { useState, useEffect, useMemo } from "react";
import { Plane } from "lucide-react";

interface Airport {
    id: string;
    code: string;
    city: string;
    name: string;
    country: string;
}

export default function AirportSelector() {
    const [airports, setAirports] = useState<Airport[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        // Confidence of the currently shown airport: 0 none, 1 IP (coarse), 2 GPS (precise).
        // Only ever UPGRADE — a coarse IP guess shows fast and a precise GPS fix overrides it.
        let bestQuality = 0;
        let locked = false;

        const api = process.env.NEXT_PUBLIC_API_URL;

        // Ask the backend for the nearest commercial airport to these coordinates,
        // then show it. Everything is data-driven — no hardcoded airport lists.
        const applyNearest = async (lat: number, lon: number, quality: number) => {
            if (cancelled || locked || quality <= bestQuality) return;
            if (localStorage.getItem("manualSelection") === "true") { locked = true; return; }
            try {
                const res = await fetch(`${api}/airports/nearest?lat=${lat}&lon=${lon}`);
                if (!res.ok) return;
                const a: Airport = await res.json();
                // Re-check after the await — a higher-quality result may have landed meanwhile.
                if (cancelled || locked || quality <= bestQuality) return;
                if (localStorage.getItem("manualSelection") === "true") { locked = true; return; }
                bestQuality = quality;
                setSearchTerm(`${a.code} - ${a.city}`);
                localStorage.setItem("selectedAirport", a.code);
                window.dispatchEvent(new Event("airportChange"));
                if (quality >= 2) locked = true; // precise GPS fix — stop detecting
            } catch {
                /* ignore — the other detection path may still succeed */
            }
        };

        // Precise: the browser's live location (GPS / Wi-Fi).
        const detectByGPS = () => {
            if (!("geolocation" in navigator)) return;
            navigator.geolocation.getCurrentPosition(
                (pos) => applyNearest(pos.coords.latitude, pos.coords.longitude, 2),
                (err) => console.warn("Geolocation denied or unavailable:", err),
                { enableHighAccuracy: true, timeout: 8000 }
            );
        };

        // Coarse fallback: approximate coordinates from the visitor's IP (two providers).
        const detectByIP = async () => {
            if (locked || bestQuality >= 2) return;
            
            const cachedLat = sessionStorage.getItem("ip_lat");
            const cachedLon = sessionStorage.getItem("ip_lon");
            if (cachedLat && cachedLon) {
                await applyNearest(Number(cachedLat), Number(cachedLon), 1);
                return;
            }

            const providers = ["https://ipapi.co/json/", "https://ipwho.is/"];
            for (const url of providers) {
                if (locked || bestQuality >= 2) return;
                try {
                    const res = await fetch(url);
                    if (!res.ok) continue;
                    const d = await res.json();
                    const lat = Number(d.latitude);
                    const lon = Number(d.longitude);
                    if (Number.isFinite(lat) && Number.isFinite(lon)) {
                        sessionStorage.setItem("ip_lat", lat.toString());
                        sessionStorage.setItem("ip_lon", lon.toString());
                        await applyNearest(lat, lon, 1);
                        return;
                    }
                } catch {
                    /* try the next provider */
                }
            }
        };

        const init = async () => {
            try {
                // Clear manual lock on every fresh page load so detection runs again.
                // If the user is in a new location, they'll get the correct airport.
                // Manual selection only prevents override during the same session.
                localStorage.removeItem("manualSelection");

                const response = await fetch(`${api}/airports/`);
                if (!response.ok) return;
                const data: Airport[] = await response.json();
                if (cancelled) return;
                setAirports(data);

                const saved = localStorage.getItem("selectedAirport");

                if (saved) {
                    const found = data.find((a) => a.code === saved);
                    if (found) {
                        setSearchTerm(`${found.code} - ${found.city}`);
                        bestQuality = 1; // show last-known instantly, let a live GPS fix upgrade it
                    }
                } else {
                    // Neutral placeholder — never show a wrong airport while detecting.
                    setSearchTerm("Detecting…");
                }

                // Run both detection methods concurrently; GPS (quality 2) wins over IP (quality 1).
                detectByGPS();
                detectByIP();

const timeoutId = window.setTimeout(() => {
                    if (cancelled || bestQuality > 0 || localStorage.getItem("manualSelection") === "true") return;
                    setSearchTerm("");
                }, 9000);
                
                // Attach timeout ID to cleanup function scope
                (init as { timeoutId?: number }).timeoutId = timeoutId;
            } catch (error) {
                console.error("Failed to fetch airports:", error);
                if (!cancelled) setSearchTerm("");
            }
        };
 
        init();
        return () => { 
            cancelled = true;
            const typedInit = init as { timeoutId?: number };
            if (typedInit.timeoutId) clearTimeout(typedInit.timeoutId);
        };
    }, []);

    const handleSelect = (code: string, city: string) => {
        setSearchTerm(`${code} - ${city}`);
        localStorage.setItem("selectedAirport", code);
        localStorage.setItem("manualSelection", "true"); // User manually picked this
        setIsOpen(false);
        window.dispatchEvent(new Event("airportChange"));
    };

    const filteredAirports = useMemo(() => {
        return airports
            .filter(a =>
                (a.code || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                (a.city || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                (a.name || "").toLowerCase().includes(searchTerm.toLowerCase())
            )
            .slice(0, 10); // Show only top 10 results
    }, [airports, searchTerm]);

    return (
        <div className="relative flex items-center gap-2 bg-white/5 border border-white/10 hover:border-white/30 transition-all duration-300 rounded-full px-6 py-2 backdrop-blur-md min-w-[180px] group">
            <Plane className="w-3.5 h-3.5 text-white/50 group-hover:text-yellow-500 transition-colors" />
            <input
                type="text"
                className="bg-transparent text-white text-[11px] font-bold focus:outline-none cursor-pointer uppercase tracking-widest w-full placeholder:text-white/30"
                value={searchTerm}
                onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setIsOpen(true);
                }}
                onFocus={() => setIsOpen(true)}
                placeholder="Search Airport..."
            />

            {isOpen && searchTerm.length > 0 && (
                <div className="absolute top-full left-0 mt-2 w-full bg-neutral-900 border border-white/10 rounded-xl overflow-hidden shadow-2xl z-50 max-h-60 overflow-y-auto">
                    {filteredAirports.length > 0 ? (
                        filteredAirports.map((airport) => (
                            <div
                                key={airport.id}
                                className="px-4 py-3 hover:bg-yellow-500 hover:text-black cursor-pointer transition-colors text-xs font-bold border-b border-white/5 last:border-0"
                                onClick={() => handleSelect(airport.code, airport.city)}
                            >
                                <div className="flex justify-between">
                                    <span>{airport.code}</span>
                                    <span className="opacity-70 font-normal">{airport.city}</span>
                                </div>
                                <div className="text-[10px] font-normal opacity-60 truncate">{airport.name}</div>
                            </div>
                        ))
                    ) : (
                        <div className="px-4 py-3 text-xs text-gray-500 italic">No airports found</div>
                    )}
                </div>
            )}
        </div>
    );
}
