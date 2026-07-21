"use client";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Image as ImageIcon } from "lucide-react";
import Navbar from "@/components/Navbar";
import Image from "next/image";

interface Poster {
    id: string;
    title: string;
    image_filename: string;
    created_at: string;
}

export default function PromotionsPage() {
    const [posters, setPosters] = useState<Poster[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchPosters = async () => {
            try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/posters`);
                if (res.ok) {
                    const data = await res.json();
                    setPosters(data);
                }
            } catch (err) {
                console.error("Failed to fetch posters:", err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchPosters();
    }, []);

    return (
        <div className="min-h-screen bg-neutral-950 text-white">
            <Navbar />
            
            <div className="pt-24 pb-24 max-w-7xl mx-auto px-6 md:px-12">
                <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-16"
                >
                    <h1 className="text-4xl md:text-6xl font-black mb-4 tracking-tighter">
                        EXCLUSIVE <span className="text-yellow-500">OFFERS</span>
                    </h1>
                    <p className="text-neutral-400 text-sm md:text-base max-w-2xl mx-auto uppercase tracking-widest">
                        Discover the latest promotions, packages, and seasonal offers at Skyprime Hospitality.
                    </p>
                </motion.div>

                {isLoading ? (
                    <div className="flex justify-center items-center h-64">
                        <Loader2 className="w-10 h-10 text-yellow-500 animate-spin" />
                    </div>
                ) : posters.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-white/5 rounded-[2.5rem] bg-neutral-900/50">
                        <ImageIcon className="w-16 h-16 text-neutral-600 mb-4 opacity-50" />
                        <h3 className="text-xl font-bold text-neutral-400">No active promotions right now.</h3>
                        <p className="text-neutral-500 mt-2 text-sm uppercase tracking-widest">Check back later for exclusive deals.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {posters.map((poster, idx) => (
                            <motion.div 
                                key={poster.id}
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                transition={{ delay: idx * 0.1 }}
                                className="group relative bg-neutral-900 rounded-[2rem] overflow-hidden border border-white/10 hover:border-yellow-500/50 transition-all shadow-2xl"
                            >
                                <div className="aspect-[3/4] relative overflow-hidden flex items-center justify-center bg-black">
                                    <Image
                                        src={`/posters/${poster.image_filename}`}
                                        alt={poster.title}
                                        fill
                                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                        className="object-contain group-hover:scale-105 transition-transform duration-700"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-8 pointer-events-none">
                                        <h3 className="text-2xl font-black text-white leading-tight mb-2 drop-shadow-lg">{poster.title}</h3>
                                        <p className="text-yellow-500 text-xs font-bold uppercase tracking-widest drop-shadow-md">
                                            Posted on {new Date(poster.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
