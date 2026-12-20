"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { toast } from "sonner";

export function TrackingControl() {
    const driverId = useAuthStore((s) => s.user?.driver_id);
    const [selectedOrderId, setSelectedOrderId] = useState<number>(0);
    const [isTracking, setIsTracking] = useState(false);
    const [lastPos, setLastPos] = useState<{ lat: number; lng: number; at: string } | null>(null);
    const [stopType, setStopType] = useState("Parada");
    const [stopDesc, setStopDesc] = useState("");
    const watchIdRef = useRef<number | null>(null);

    const { data } = useQuery({
        queryKey: ["driver-orders-tracking", driverId],
        queryFn: async () => (await api.get(`/orders/driver/${driverId}?limit=20`)).data,
        enabled: Boolean(driverId),
    });

    const activeOrders = (data?.items || []).filter(
        (o: { Status: string }) => o.Status === "asignada" || o.Status === "en camino"
    );

    useEffect(() => {
        if (!selectedOrderId && activeOrders.length > 0) {
            setSelectedOrderId(activeOrders[0].ID);
        }
    }, [activeOrders, selectedOrderId]);

    const stopTracking = () => {
        if (watchIdRef.current !== null && navigator.geolocation) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
        }
        setIsTracking(false);
    };

    useEffect(() => () => stopTracking(), []);

    const startTracking = () => {
        if (!selectedOrderId) {
            toast.error("Selecciona una orden activa primero");
            return;
        }
        if (!navigator.geolocation) {
            toast.error("Tu navegador no soporta geolocalización GPS");
            return;
        }
        setIsTracking(true);
        watchIdRef.current = navigator.geolocation.watchPosition(
            async (pos) => {
                const { latitude, longitude, accuracy, speed } = pos.coords;
                try {
                    await api.post("/tracks", {
                        order_id: selectedOrderId,
                        latitude,
                        longitude,
                        accuracy_m: accuracy,
                        speed_kmh: speed ? speed * 3.6 : undefined,
                        recorded_at: new Date().toISOString(),
                    });
                    setLastPos({ lat: latitude, lng: longitude, at: new Date().toLocaleTimeString("es-CO") });
                } catch {
                    // silent retry on next GPS tick
                }
            },
            () => {
                toast.error("Permiso de ubicación denegado o GPS no disponible");
                stopTracking();
            },
            { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
        );
        toast.success("Transmisión GPS en vivo iniciada");
    };

    const registerStop = async () => {
        if (!selectedOrderId || !lastPos) {
            toast.error("Activa el GPS primero para registrar una parada con coordenadas reales");
            return;
        }
        try {
            await api.post("/stops/register", {
                order_id: selectedOrderId,
                latitude: lastPos.lat,
                longitude: lastPos.lng,
                type_stop: stopType,
                description: stopDesc.trim() || undefined,
            });
            setStopDesc("");
            toast.success(`Parada (${stopType}) registrada correctamente`);
        } catch {
            toast.error("No se pudo registrar la parada");
        }
    };

    return (
        <div className="max-w-xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Control de Telemetría GPS y Paradas</h1>
                <p className="text-xs text-slate-500">Envía coordenadas reales WGS84 al centro de control y portal público.</p>
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Orden Activa</label>
                <select
                    value={selectedOrderId}
                    onChange={(e) => setSelectedOrderId(Number(e.target.value))}
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                >
                    <option value={0}>Selecciona una orden...</option>
                    {activeOrders.map((o: { ID: number; Status: string; TypeService: string }) => (
                        <option key={o.ID} value={o.ID}>
                            Orden #{o.ID} — {o.Status} ({o.TypeService})
                        </option>
                    ))}
                </select>
            </div>

            <div className="flex gap-3">
                {!isTracking ? (
                    <button onClick={startTracking} className="flex-1 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer">
                        Activar GPS en Vivo
                    </button>
                ) : (
                    <button onClick={stopTracking} className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer">
                        Detener Transmisión GPS
                    </button>
                )}
            </div>

            {lastPos && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-xs text-emerald-900">
                    Última ubicación enviada: <strong>{lastPos.lat.toFixed(5)}, {lastPos.lng.toFixed(5)}</strong> a las {lastPos.at}
                </div>
            )}

            <div className="border-t pt-4 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Registrar Parada Operativa (CU20)</h2>
                <select value={stopType} onChange={(e) => setStopType(e.target.value)} className="w-full rounded-lg border px-3 py-2 text-sm">
                    <option value="Parada">Parada (Descanso / Combustible)</option>
                    <option value="Recogida">Recogida</option>
                    <option value="Entrega">Entrega</option>
                    <option value="Incidente">Incidente</option>
                </select>
                <input
                    className="w-full rounded-lg border px-3 py-2 text-sm"
                    placeholder="Descripción de la parada..."
                    value={stopDesc}
                    onChange={(e) => setStopDesc(e.target.value)}
                />
                <button onClick={registerStop} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
                    Registrar Parada con GPS
                </button>
            </div>
        </div>
    );
}
