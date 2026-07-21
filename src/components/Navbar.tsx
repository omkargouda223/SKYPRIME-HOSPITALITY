"use client";
import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { Menu, X, LogOut, User, Home, Briefcase, Sparkles, PhoneCall } from "lucide-react";
import AirportSelector from "./AirportSelector";
import { useAuth } from "@/context/AuthContext";

export default function Navbar() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { isLoggedIn, logout } = useAuth();
    const router = useRouter();
    const pathname = usePathname();

    const handleLogout = async () => {
        await logout();
        setIsMobileMenuOpen(false);
        router.push("/login");
        router.refresh();
    };

    return (
        <nav suppressHydrationWarning className="fixed top-0 w-full z-50 px-3 md:px-4 py-2 bg-gradient-to-r from-black via-neutral-900/90 to-black backdrop-blur-3xl flex justify-between items-center transition-all duration-300 shadow-[0_10px_40px_rgba(250,204,21,0.05)]">
            {/* Shimmering Golden Bottom Border */}
            <div className="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-yellow-500/60 to-transparent shadow-[0_0_10px_rgba(250,204,21,0.5)]"></div>

            {/* Logo Area */}
            <Link href="/" className="flex items-center gap-3 group z-50">
                <div className="w-10 h-10 md:w-12 md:h-12 transition-transform duration-300 group-hover:scale-110">
                    <Image
                        src="/lo.png"
                        alt="Skyprime Hospitality Logo"
                        width={80}
                        height={80}
                        priority
                        unoptimized
                        className="object-contain"
                    />
                </div>
                <div className="flex flex-col">
                    <span className="font-black text-base md:text-xl tracking-tighter leading-none bg-gradient-to-r from-white via-yellow-100 to-white text-transparent bg-clip-text drop-shadow-[0_0_8px_rgba(255,255,255,0.3)] group-hover:drop-shadow-[0_0_12px_rgba(250,204,21,0.5)] transition-all">
                        SKYPRIME
                    </span>
                    <span className="text-yellow-500 font-black text-[10px] md:text-xs tracking-[0.3em] leading-none mt-1 drop-shadow-[0_0_5px_rgba(250,204,21,0.5)]">
                        HOSPITALITY
                    </span>
                </div>
            </Link>

            {/* Desktop Links (Hidden on Mobile) */}
            <div className="hidden lg:flex gap-6 xl:gap-8 text-[11px] font-black uppercase tracking-[0.2em] text-neutral-300 items-center">
                <Link href="/" className="relative group transition-colors flex items-center gap-2 hover:text-yellow-400">
                    <Home className={`w-3.5 h-3.5 group-hover:scale-110 transition-transform ${pathname === "/" ? "text-yellow-500 animate-pulse drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" : ""}`} /> Home
                    <span className="absolute -bottom-1.5 left-0 w-0 h-[2px] bg-gradient-to-r from-yellow-500 to-yellow-200 transition-all duration-300 group-hover:w-full shadow-[0_0_8px_rgba(250,204,21,0.8)]"></span>
                </Link>
                <Link href="/services" className="relative group transition-colors flex items-center gap-2 hover:text-yellow-400">
                    <Briefcase className={`w-3.5 h-3.5 group-hover:scale-110 transition-transform ${pathname.startsWith("/services") ? "text-yellow-500 animate-pulse drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" : ""}`} /> Services
                    <span className="absolute -bottom-1.5 left-0 w-0 h-[2px] bg-gradient-to-r from-yellow-500 to-yellow-200 transition-all duration-300 group-hover:w-full shadow-[0_0_8px_rgba(250,204,21,0.8)]"></span>
                </Link>
                <Link href="/promotions" className="relative group transition-colors flex items-center gap-2 hover:text-yellow-400">
                    <Sparkles className={`w-3.5 h-3.5 group-hover:scale-110 transition-transform ${pathname.startsWith("/promotions") ? "text-yellow-500 animate-pulse drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" : ""}`} /> Promotions
                    <span className="absolute -bottom-1.5 left-0 w-0 h-[2px] bg-gradient-to-r from-yellow-500 to-yellow-200 transition-all duration-300 group-hover:w-full shadow-[0_0_8px_rgba(250,204,21,0.8)]"></span>
                </Link>
                <Link href="/contact" className="relative group transition-colors flex items-center gap-2 hover:text-yellow-400">
                    <PhoneCall className={`w-3.5 h-3.5 group-hover:scale-110 transition-transform ${pathname.startsWith("/contact") ? "text-yellow-500 animate-pulse drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" : ""}`} /> Contact
                    <span className="absolute -bottom-1.5 left-0 w-0 h-[2px] bg-gradient-to-r from-yellow-500 to-yellow-200 transition-all duration-300 group-hover:w-full shadow-[0_0_8px_rgba(250,204,21,0.8)]"></span>
                </Link>
            </div>

            {/* Right Side Actions & Mobile Toggle */}
            <div className="flex items-center gap-3 md:gap-4 z-50">
                <AirportSelector />
                
                {!isLoggedIn ? (
                    <>
                        {/* Register Button (Desktop Only) */}
                        <Link href="/register" className="hidden md:block">
                            <button className="px-6 py-2 bg-gradient-to-r from-white/5 to-white/10 border border-yellow-500/30 hover:border-yellow-500 text-white font-black text-[11px] uppercase tracking-[0.2em] rounded-full transition-all duration-300 active:scale-95 shadow-[0_0_15px_rgba(250,204,21,0.1)] hover:shadow-[0_0_20px_rgba(250,204,21,0.3)] backdrop-blur-md">
                                REGISTER
                            </button>
                        </Link>

                        {/* Login Button (Desktop Only) */}
                        <Link href="/login" className="hidden md:block">
                            <button className="px-6 py-2 bg-gradient-to-r from-yellow-500 to-yellow-400 text-black font-black text-[11px] uppercase tracking-[0.2em] rounded-full hover:from-yellow-400 hover:to-yellow-300 transition-all shadow-[0_0_20px_rgba(250,204,21,0.4)] hover:shadow-[0_0_30px_rgba(250,204,21,0.6)] active:scale-95">
                                LOGIN
                            </button>
                        </Link>
                    </>
                ) : (
                    <>
                        <Link href="/bookings" className="hidden md:block">
                             <button className="px-6 py-2 bg-gradient-to-r from-white/5 to-white/10 border border-yellow-500/30 hover:border-yellow-500 text-white font-black text-[11px] uppercase tracking-[0.2em] rounded-full transition-all duration-300 active:scale-95 flex items-center gap-2 shadow-[0_0_15px_rgba(250,204,21,0.1)] hover:shadow-[0_0_20px_rgba(250,204,21,0.3)] backdrop-blur-md">
                                <User className="w-3.5 h-3.5 text-yellow-500" />
                                MY BOOKINGS
                            </button>
                        </Link>
                        <button 
                            onClick={handleLogout}
                            className="hidden md:flex px-4 py-2 bg-gradient-to-r from-yellow-500 to-yellow-400 text-black font-black rounded-full hover:from-yellow-400 hover:to-yellow-300 transition-all shadow-[0_0_20px_rgba(250,204,21,0.4)] hover:shadow-[0_0_30px_rgba(250,204,21,0.6)] active:scale-95 items-center justify-center"
                            title="Logout"
                        >
                            <LogOut className="w-4 h-4" />
                        </button>
                    </>
                )}

                {/* Hamburger Icon */}
                <button
                    className="md:hidden w-10 h-10 flex items-center justify-center bg-white/5 border border-white/10 rounded-full text-white hover:bg-yellow-500 hover:text-black transition-all active:scale-95 ml-2"
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    aria-label="Toggle navigation menu"
                    aria-expanded={isMobileMenuOpen}
                >
                    {isMobileMenuOpen ? <X className="w-8 h-8" /> : <Menu className="w-8 h-8" />}
                </button>
            </div>

            {/* Mobile Menu Overlay */}
            {isMobileMenuOpen && (
                <div className="absolute top-0 left-0 w-full h-screen bg-neutral-950/95 backdrop-blur-xl flex flex-col items-center justify-center gap-10 md:hidden z-40">
                    <div className="mb-4">
                        <AirportSelector />
                    </div>
                    <Link
                        href="/"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="text-2xl font-bold text-white uppercase tracking-widest hover:text-yellow-500 transition-colors"
                    >
                        Home
                    </Link>
                    <Link
                        href="/services"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="text-2xl font-bold text-white uppercase tracking-widest hover:text-yellow-500 transition-colors"
                    >
                        Services
                    </Link>
                    <Link
                        href="/promotions"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="text-2xl font-bold text-white uppercase tracking-widest hover:text-yellow-500 transition-colors"
                    >
                        Promotions
                    </Link>
                    <Link
                        href="/contact"
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="text-2xl font-bold text-white uppercase tracking-widest hover:text-yellow-500 transition-colors"
                    >
                        Contact
                    </Link>

                    {isLoggedIn && (
                        <Link
                            href="/bookings"
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="text-2xl font-bold text-white uppercase tracking-widest hover:text-yellow-500 transition-colors"
                        >
                            My Bookings
                        </Link>
                    )}

                    {!isLoggedIn ? (
                        <>
                            <Link href="/register" onClick={() => setIsMobileMenuOpen(false)}>
                                <button className="px-10 py-4 border border-yellow-500 text-yellow-500 font-black text-lg rounded-full active:scale-95">
                                    REGISTER
                                </button>
                            </Link>
                            <Link href="/login" onClick={() => setIsMobileMenuOpen(false)}>
                                <button className="px-10 py-4 bg-yellow-500 text-black font-black text-lg rounded-full shadow-[0_0_30px_rgba(250,204,21,0.4)] active:scale-95">
                                    LOGIN
                                </button>
                            </Link>
                        </>
                    ) : (
                        <button 
                            onClick={handleLogout}
                            className="px-10 py-4 bg-yellow-500 text-black font-black text-lg rounded-full shadow-[0_0_30px_rgba(250,204,21,0.4)] active:scale-95 flex items-center gap-2"
                        >
                            <LogOut className="w-6 h-6" />
                            LOGOUT
                        </button>
                    )}
                </div>
            )}
        </nav>
    );
}
