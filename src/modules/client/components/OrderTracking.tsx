"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useOrderTracking } from "../hooks/useOrderTracking";
import { HybridMap, type MapMarkerItem } from "@/modules/shared/components/HybridMap";
import { resolveMediaUrl } from "@/lib/apiClient";
import { ROUTES } from "@/modules/shared/constants/routes";

interface OrderTrackingProps {
    orderNumber: string;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
    pendiente: { label: "Pendiente de Despacho", cls: "bg-amber-100 text-amber-800" },
    asignado: { label: "Asignado a Flota", cls: "bg-indigo-100 text-indigo-800" },
    "en camino": { label: "En Camino", cls: "bg-blue-100 text-blue-800" },
    entregado: { label: "Entregado", cls: "bg-emerald-100 text-emerald-800" },
    incidente: { label: "Novedad en Ruta", cls: "bg-orange-100 text-orange-800" },
    cancelado: { label: "Cancelado", cls: "bg-red-100 text-red-800" },
};

export function OrderTracking({ orderNumber }: OrderTrackingProps) {
    const { tracking, isLoading, error, isLiveConnected, refetch } = useOrderTracking(orderNumber);

    const markers: MapMarkerItem[] = useMemo(() => {
        if (!tracking) return [];
        const list: MapMarkerItem[] = [];
        if (tracking.origin_coords) {
            list.push({
                id: "origin",
                position: { lat: tracking.origin_coords.latitude, lng: tracking.origin_coords.longitude },
                title: "Origen",
                subtitle: tracking.origin,
                color: "slate",
            });
        }
        if (tracking.destination_coords) {
            list.push({
                id: "dest",
                position: { lat: tracking.destination_coords.latitude, lng: tracking.destination_coords.longitude },
                title: "Destino",
                subtitle: tracking.destination,
                color: "green",
            });
        }
        if (tracking.current_location) {
            list.push({
                id: "driver-live",
                position: {
                    lat: tracking.current_location.latitude,
                    lng: tracking.current_location.longitude,
                },
                title: "Ubicación actual del envío",
                subtitle: new Date(tracking.current_location.timestamp).toLocaleTimeString("es-CO"),
                color: "blue",
            });
        }
        return list;
    }, [tracking]);

    const routePath = useMemo(() => {
        if (!tracking?.tracking_history?.length) return [];
        return [...tracking.tracking_history]
            .reverse()
            .map((p) => ({ lat: p.latitude, lng: p.longitude }));
    }, [tracking]);

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50">
                <div className="text-center">
                    <div className="mx-auto h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600" />
                    <p className="mt-4 text-sm text-slate-600">Consultando guía {orderNumber} en ProTrack...</p>
                </div>
            </div>
        );
    }

    if (error || !tracking) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
                <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <h1 className="text-xl font-bold text-slate-900">Guía no encontrada</h1>
                    <p className="mt-2 text-sm text-slate-600">{error}</p>
                    <div className="mt-6 flex justify-center gap-3">
                        <Link href={ROUTES.client.tracking} className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
                            Buscar otra guía
                        </Link>
                        <button onClick={refetch} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer">
                            Reintentar
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const badge = STATUS_BADGE[tracking.status.toLowerCase()] || { label: tracking.status, cls: "bg-slate-100 text-slate-800" };

    return (
        <div className="min-h-screen bg-slate-50">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
                    <Link href={ROUTES.client.tracking} className="flex items-center gap-2.5">
                        <Image
                            src="/brand/protrack-signal-isotipo-light.png"
                            alt="ProTrack"
                            width={34}
                            height={38}
                            className="h-9 w-auto object-contain"
                            priority
                        />
                        <span className="text-lg font-bold text-slate-900">ProTrack Rastreo</span>
                    </Link>
                    <div className="flex items-center gap-3">
                        {isLiveConnected && (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                En vivo
                            </span>
                        )}
                        <Link href={ROUTES.client.tracking} className="text-xs font-semibold text-blue-600 hover:underline">
                            Nueva consulta
                        </Link>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-6xl p-4 sm:p-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left Column: Details + Timeline + POD */}
                <div className="space-y-6 lg:col-span-5">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-slate-500">Número de Guía</p>
                                <h1 className="text-2xl font-bold text-slate-900">{tracking.num_package}</h1>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.cls}`}>{badge.label}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs">
                            <div>
                                <p className="text-slate-500">Remitente</p>
                                <p className="font-semibold text-slate-900">{tracking.sender_name || "Comercio aliado"}</p>
                            </div>
                            <div>
                                <p className="text-slate-500">Destinatario</p>
                                <p className="font-semibold text-slate-900">{tracking.receiver_name}</p>
                                <p className="text-slate-400">{tracking.receiver_phone}</p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-slate-500">Origen</p>
                                <p className="font-medium text-slate-800">{tracking.origin}</p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-slate-500">Destino</p>
                                <p className="font-semibold text-slate-900">{tracking.destination}</p>
                            </div>
                            {tracking.estimated_delivery_at && tracking.status !== "entregado" && (
                                <div className="col-span-2 rounded-xl bg-blue-50 p-3 text-blue-900">
                                    <p className="text-[11px] uppercase font-semibold">Entrega Estimada</p>
                                    <p className="text-sm font-bold">
                                        {new Date(tracking.estimated_delivery_at).toLocaleString("es-CO")}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Visual Timeline */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                        <h2 className="text-sm font-bold text-slate-900 mb-4">Historial de Eventos</h2>
                        <ol className="relative border-l-2 border-blue-100 ml-2 space-y-5">
                            {(tracking.timeline || []).map((ev, i) => (
                                <li key={i} className="ml-5">
                                    <span className="absolute -left-[9px] flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 ring-4 ring-white" />
                                    <p className="text-sm font-semibold text-slate-900">{ev.title}</p>
                                    <p className="text-xs text-slate-600">{ev.description}</p>
                                    <p className="mt-0.5 text-[11px] text-slate-400">
                                        {new Date(ev.timestamp).toLocaleString("es-CO")}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    </div>

                    {/* Proof of Delivery (POD) Card */}
                    {tracking.pod?.verified && (
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6 space-y-3">
                            <h2 className="text-sm font-bold text-emerald-900">Comprobante de Entrega Verificado (POD)</h2>
                            {tracking.pod.photo_url && (
                                <img
                                    src={resolveMediaUrl(tracking.pod.photo_url) || ""}
                                    alt="Prueba de entrega"
                                    className="w-full max-h-64 rounded-xl object-contain bg-white border"
                                />
                            )}
                            {tracking.pod.observation && (
                                <p className="text-xs text-emerald-900">{tracking.pod.observation}</p>
                            )}
                            {tracking.pod.evidence_hash && (
                                <p className="font-mono text-[10px] break-all text-emerald-800">
                                    Sello Ley 527 (SHA-256): {tracking.pod.evidence_hash}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* Right Column: Single Live Hybrid Map */}
                <div className="lg:col-span-7">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-bold text-slate-900">Mapa de Trayectoria en Tiempo Real</h2>
                            <span className="text-xs text-slate-500">
                                {tracking.tracking_history.length} punto(s) GPS · Datos protegidos Ley 1581
                            </span>
                        </div>
                        <HybridMap
                            height="520px"
                            markers={markers}
                            routePath={routePath}
                            center={
                                tracking.current_location
                                    ? { lat: tracking.current_location.latitude, lng: tracking.current_location.longitude }
                                    : tracking.destination_coords
                                    ? { lat: tracking.destination_coords.latitude, lng: tracking.destination_coords.longitude }
                                    : undefined
                            }
                        />
                    </div>
                </div>
            </main>
        </div>
    );
}
