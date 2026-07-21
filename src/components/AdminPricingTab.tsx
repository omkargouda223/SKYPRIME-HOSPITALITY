"use client";
import React, { useEffect, useState } from "react";
import { Loader2, Plus, Edit2, Trash2, CheckCircle, XCircle } from "lucide-react";
import { getCurrencySymbol } from "@/lib/utils";

interface Service { id: string; name: string; price: number; currency: string; }
interface CountryPrice { id: string; service_id: string; country_code: string; price: number; currency: string; }
interface AirportPrice { id: string; service_id: string; airport_id: string; airport_code: string; airport_name: string; price: number; currency: string; }
interface PricingOption { id: string; category: string; name: string; variant?: string; price: number; is_active: boolean; }

export default function AdminPricingTab() {
    const [services, setServices] = useState<Service[]>([]);
    const [countryPrices, setCountryPrices] = useState<CountryPrice[]>([]);
    const [airportPrices, setAirportPrices] = useState<AirportPrice[]>([]);
    const [options, setOptions] = useState<PricingOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<{ text: string, type: "success" | "error" } | null>(null);

    // Editing state
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editValue, setEditValue] = useState<number>(0);

    const fetchData = async () => {
        setLoading(true);
        try {
            const reqOpts = { headers: { "Content-Type": "application/json" }, credentials: "include" as RequestCredentials };
            const [svcRes, cpRes, apRes, optRes] = await Promise.all([
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/pricing/services`, reqOpts),
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/pricing/countries`, reqOpts),
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/pricing/airports`, reqOpts),
                fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/pricing/options`, reqOpts)
            ]);
            
            if (svcRes.ok) setServices(await svcRes.json());
            if (cpRes.ok) setCountryPrices(await cpRes.json());
            if (apRes.ok) setAirportPrices(await apRes.json());
            if (optRes.ok) setOptions(await optRes.json());
        } catch (e) {
            setError("Failed to load pricing data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const showMessage = (text: string, type: "success" | "error") => {
        setMessage({ text, type });
        setTimeout(() => setMessage(null), 3000);
    };

    const handleUpdate = async (type: string, id: string) => {
        try {
            const reqOpts = { 
                method: "PUT", 
                headers: { "Content-Type": "application/json" }, 
                credentials: "include" as RequestCredentials,
                body: JSON.stringify({ price: editValue })
            };
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/pricing/${type}/${id}`, reqOpts);
            if (!res.ok) throw new Error();
            
            showMessage("Price updated successfully!", "success");
            setEditingId(null);
            fetchData();
        } catch {
            showMessage("Failed to update price.", "error");
        }
    };

    const handleDelete = async (type: string, id: string) => {
        if (!confirm("Are you sure you want to delete this override?")) return;
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/pricing/${type}/${id}`, {
                method: "DELETE",
                credentials: "include"
            });
            if (!res.ok) throw new Error();
            showMessage("Deleted successfully!", "success");
            fetchData();
        } catch {
            showMessage("Failed to delete.", "error");
        }
    };

    if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-yellow-500 animate-spin" /></div>;

    const renderEditableCell = (id: string, currentPrice: number, type: string, currency: string) => (
        editingId === id ? (
            <div className="flex items-center gap-2">
                <input 
                    type="number" 
                    value={editValue} 
                    onChange={(e) => setEditValue(Number(e.target.value))}
                    className="bg-neutral-800 text-white px-2 py-1 rounded w-24 border border-neutral-700 focus:outline-none focus:border-yellow-500"
                />
                <button onClick={() => handleUpdate(type, id)} className="text-green-500 hover:text-green-400"><CheckCircle className="w-5 h-5" /></button>
                <button onClick={() => setEditingId(null)} className="text-red-500 hover:text-red-400"><XCircle className="w-5 h-5" /></button>
            </div>
        ) : (
            <div className="flex items-center gap-4">
                <span className="font-mono">{getCurrencySymbol(currency)}{currentPrice}</span>
                <button 
                    onClick={() => { setEditingId(id); setEditValue(currentPrice); }}
                    className="text-neutral-500 hover:text-yellow-500 transition-colors"
                >
                    <Edit2 className="w-4 h-4" />
                </button>
            </div>
        )
    );

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {message && (
                <div className={`p-4 rounded-xl flex items-center gap-3 ${message.type === 'success' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                    {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                    <p className="font-medium">{message.text}</p>
                </div>
            )}

            {/* Service Base Prices */}
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
                <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                    <div>
                        <h2 className="text-xl font-bold text-white">Service Base Prices</h2>
                        <p className="text-sm text-neutral-400">Default prices applied to all airports without overrides.</p>
                    </div>
                </div>
                <div className="p-6">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-neutral-400 text-sm border-b border-white/10">
                                <th className="pb-3 font-medium">Service Name</th>
                                <th className="pb-3 font-medium">Base Price</th>
                            </tr>
                        </thead>
                        <tbody>
                            {services.map(s => (
                                <tr key={s.id} className="border-b border-white/5 last:border-0">
                                    <td className="py-4 font-medium text-white">{s.name}</td>
                                    <td className="py-4">
                                        {renderEditableCell(s.id, s.price, "services", s.currency)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Country Price Overrides */}
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
                <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                    <div>
                        <h2 className="text-xl font-bold text-white">Country Overrides</h2>
                        <p className="text-sm text-neutral-400">Set specific prices for entire countries (converts to USD for non-Indian airports).</p>
                    </div>
                </div>
                <div className="p-6">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-neutral-400 text-sm border-b border-white/10">
                                <th className="pb-3 font-medium">Country Code</th>
                                <th className="pb-3 font-medium">Service</th>
                                <th className="pb-3 font-medium">Price</th>
                                <th className="pb-3 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {countryPrices.map(cp => {
                                const svc = services.find(s => s.id === cp.service_id);
                                return (
                                <tr key={cp.id} className="border-b border-white/5 last:border-0">
                                    <td className="py-4 font-bold text-white">{cp.country_code}</td>
                                    <td className="py-4 text-neutral-300">{svc?.name || "Unknown"}</td>
                                    <td className="py-4">
                                        {renderEditableCell(cp.id, cp.price, "countries", cp.currency)}
                                    </td>
                                    <td className="py-4">
                                        <button onClick={() => handleDelete("countries", cp.id)} className="text-neutral-500 hover:text-red-500">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            )})}
                            {countryPrices.length === 0 && (
                                <tr><td colSpan={4} className="py-8 text-center text-neutral-500">No country overrides set.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            
            {/* Airport Price Overrides */}
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
                <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                    <div>
                        <h2 className="text-xl font-bold text-white">Airport Overrides</h2>
                        <p className="text-sm text-neutral-400">Highest priority pricing. Overrides both country and base prices.</p>
                    </div>
                </div>
                <div className="p-6">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="text-neutral-400 text-sm border-b border-white/10">
                                <th className="pb-3 font-medium">Airport</th>
                                <th className="pb-3 font-medium">Service</th>
                                <th className="pb-3 font-medium">Price</th>
                                <th className="pb-3 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {airportPrices.map(ap => {
                                const svc = services.find(s => s.id === ap.service_id);
                                return (
                                <tr key={ap.id} className="border-b border-white/5 last:border-0">
                                    <td className="py-4 text-white">
                                        <span className="font-bold">{ap.airport_code}</span> <span className="text-neutral-400 text-sm">({ap.airport_name})</span>
                                    </td>
                                    <td className="py-4 text-neutral-300">{svc?.name || "Unknown"}</td>
                                    <td className="py-4">
                                        {renderEditableCell(ap.id, ap.price, "airports", ap.currency)}
                                    </td>
                                    <td className="py-4">
                                        <button onClick={() => handleDelete("airports", ap.id)} className="text-neutral-500 hover:text-red-500">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            )})}
                            {airportPrices.length === 0 && (
                                <tr><td colSpan={4} className="py-8 text-center text-neutral-500">No airport overrides set.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add-on Pricing */}
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden backdrop-blur-sm">
                <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
                    <div>
                        <h2 className="text-xl font-bold text-white">Add-on Pricing</h2>
                        <p className="text-sm text-neutral-400">Manage prices for Limousine vehicles, zones, and Meet & Greet packages.</p>
                    </div>
                </div>
                <div className="p-6 space-y-8">
                    
                    {/* Vehicles */}
                    <div>
                        <h3 className="text-yellow-500 font-bold mb-4 uppercase text-sm tracking-wider">Vehicles (Limousine)</h3>
                        <table className="w-full text-left">
                            <tbody>
                                {options.filter(o => o.category === "vehicle").map(o => (
                                    <tr key={o.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                                        <td className="py-3 px-2 w-1/2 text-white">{o.name}</td>
                                        <td className="py-3 px-2">{renderEditableCell(o.id, o.price, "options", "INR")}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Zones */}
                    <div>
                        <h3 className="text-yellow-500 font-bold mb-4 uppercase text-sm tracking-wider">Zones (Limousine)</h3>
                        <table className="w-full text-left">
                            <tbody>
                                {options.filter(o => o.category === "zone").map(o => (
                                    <tr key={o.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                                        <td className="py-3 px-2 w-1/2 text-white">{o.name}</td>
                                        <td className="py-3 px-2">{renderEditableCell(o.id, o.price, "options", "INR")}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Packages */}
                    <div>
                        <h3 className="text-yellow-500 font-bold mb-4 uppercase text-sm tracking-wider">Packages (Meet & Greet)</h3>
                        <table className="w-full text-left">
                            <tbody>
                                {options.filter(o => o.category === "package").map(o => (
                                    <tr key={o.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                                        <td className="py-3 px-2 w-1/2 text-white">
                                            {o.name} <span className="text-neutral-500 text-sm ml-2 capitalize">({o.variant})</span>
                                        </td>
                                        <td className="py-3 px-2">{renderEditableCell(o.id, o.price, "options", "INR")}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                </div>
            </div>

        </div>
    );
}
