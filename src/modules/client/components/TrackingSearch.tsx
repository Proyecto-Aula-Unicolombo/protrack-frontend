"use client";

import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/modules/shared/ui/Button";
import { Input } from "@/modules/shared/ui/Input";
import { ROUTES } from "@/modules/shared/constants/routes";
import { FiSearch } from "react-icons/fi";

export function TrackingSearch() {
    const router = useRouter();
    const [orderNumber, setOrderNumber] = useState("");
    const [isSearching, setIsSearching] = useState(false);

    const handleSearch = () => {
        if (!orderNumber.trim()) return;
        setIsSearching(true);
        router.push(ROUTES.client.trackOrder(orderNumber.trim()));
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            handleSearch();
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col">

            {/* Main Content */}
            <div className="flex-1 flex items-center justify-center p-6">
                <div className="w-full max-w-md">
                    <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
                        {/* Brand */}
                        <Image
                            src="/brand/protrack-signal-logo-horizontal-light.png"
                            alt="ProTrack Signal"
                            width={200}
                            height={75}
                            className="mx-auto mb-6 h-14 w-auto object-contain"
                            priority
                        />

                        {/* Title */}
                        <h2 className="text-2xl font-bold text-slate-900 mb-2">
                            Ingresa tu número de pedido
                        </h2>

                        {/* Description */}
                        <p className="text-slate-600 mb-8 leading-relaxed">
                            Revisa el estado de tu pedido y su ubicación en tiempo real
                        </p>

                        {/* Search Input */}
                        <div className="space-y-4">
                            <div className="relative">
                                <Input
                                    type="text"
                                    placeholder="Ingresa el número de pedido"
                                    value={orderNumber}
                                    onChange={(e) => setOrderNumber(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    className="w-full text-center text-lg py-4 px-6 bg-slate-50 border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
                                    disabled={isSearching}
                                />
                            </div>

                            <Button
                                onClick={handleSearch}
                                disabled={!orderNumber.trim() || isSearching}
                                className="w-full py-4 text-lg font-semibold bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-all rounded-xl"
                            >
                                {isSearching ? (
                                    <div className="flex items-center justify-center gap-2">
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        Buscando...
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-center gap-2">
                                        <FiSearch size={20} />
                                        Buscar
                                    </div>
                                )}
                            </Button>
                        </div>

                        {/* Help Text */}
                        <div className="mt-8 pt-6 border-t border-slate-100">
                            <p className="text-sm text-slate-500">
                                El número de pedido se encuentra en tu confirmación de compra
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
