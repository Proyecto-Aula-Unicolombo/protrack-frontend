"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useOrderTracking } from "../hooks/useOrderTracking";
import { HybridMap, type MapMarkerItem } from "@/modules/shared/components/HybridMap";
import { useRouteGeometry } from "@/modules/shared/hooks/useRouteGeometry";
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

    const livePoint = useMemo(
        () =>
            tracking?.current_location
                ? {
                      lat: tracking.current_location.latitude,
                      lng: tracking.current_location.longitude,
                  }
                : null,
        [tracking?.current_location?.latitude, tracking?.current_location?.longitude]
    );

    const routeGeom = useRouteGeometry({
        mode: "public",
        numPackage: tracking?.num_package ?? null,
        livePoint,
        enabled: Boolean(tracking?.num_package),
        pollIntervalMs: 30000,
    });

    const markers: MapMarkerItem[] = useMemo(() => {
        if (!tracking) return [];
        const list: MapMarkerItem[] = [];
        const originPos = tracking.origin_coords
            ? { lat: tracking.origin_coords.latitude, lng: tracking.origin_coords.longitude }
            : routeGeom.origin;
        if (originPos) {
            list.push({
                id: "origin",
                position: originPos,
                kind: "origin",
                title: "Origen",
                subtitle: tracking.origin,
                color: "slate",
            });
        }
        const destPos = tracking.destination_coords
            ? { lat: tracking.destination_coords.latitude, lng: tracking.destination_coords.longitude }
            : routeGeom.destination;
        if (destPos) {
            list.push({
                id: "dest",
                position: destPos,
                kind: "destination",
                title: "Destino",
                subtitle: tracking.destination,
                badge:
                    routeGeom.geometry && routeGeom.geometry.remaining_km > 0 && tracking.status !== "entregado"
                        ? `${routeGeom.geometry.remaining_km} km · ~${routeGeom.geometry.eta_minutes} min`
                        : undefined,
                color: "green",
            });
        }
        if (tracking.current_location) {
            list.push({
                id: "driver-live",
                position: routeGeom.snappedPosition ?? {
                    lat: tracking.current_location.latitude,
                    lng: tracking.current_location.longitude,
                },
                kind: "vehicle",
                heading: routeGeom.bearing || undefined,
                pulse: tracking.status === "en camino" || tracking.status === "incidente",
                title: "Ubicación actual del envío",
                subtitle: new Date(tracking.current_location.timestamp).toLocaleTimeString("es-CO"),
                badge:
                    tracking.current_location.speed_kmh && tracking.current_location.speed_kmh > 1
                        ? `${tracking.current_location.speed_kmh.toFixed(0)} km/h`
                        : tracking.status === "en camino"
                        ? "En camino"
                        : undefined,
                color: "blue",
            });
        }
        return list;
    }, [tracking, routeGeom.origin, routeGeom.destination, routeGeom.snappedPosition, routeGeom.bearing, routeGeom.geometry]);

    const rawRoutePath = useMemo(() => {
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
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-sm font-bold text-slate-900">Mapa de Trayectoria en Tiempo Real</h2>
                            <div className="flex items-center gap-2">
                                {routeGeom.geometry && routeGeom.geometry.remaining_km > 0 && tracking.status !== "entregado" && (
                                    <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
                                        {routeGeom.geometry.remaining_km} km · ~{routeGeom.geometry.eta_minutes} min
                                    </span>
                                )}
                                <span className="text-xs text-slate-500">
                                    {tracking.tracking_history.length} punto(s) GPS · Datos protegidos Ley 1581
                                </span>
                            </div>
                        </div>
                        <HybridMap
                            height="540px"
                            markers={markers}
                            traveledPath={routeGeom.traveledPath}
                            remainingPath={routeGeom.remainingPath}
                            routePath={
                                routeGeom.traveledPath.length < 2 && routeGeom.remainingPath.length < 2
                                    ? rawRoutePath
                                    : undefined
                            }
                            snappedSource={routeGeom.geometry?.source}
                            fitKey={tracking.num_package}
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
