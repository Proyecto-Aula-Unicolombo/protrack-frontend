"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { api, API_BASE_URL } from "@/lib/apiClient";

export interface LatLng {
    lat: number;
    lng: number;
}

export interface RouteStopItem {
    id: number;
    type_stop: string;
    description: string;
    lat: number;
    lng: number;
    timestamp: string;
}

export interface RouteGeometryData {
    order_id?: number;
    status?: string;
    origin?: LatLng;
    destination?: LatLng;
    snapped_position?: LatLng;
    bearing: number;
    traveled_path: [number, number][]; // [lat, lng]
    remaining_path: [number, number][]; // [lat, lng]
    stops?: RouteStopItem[];
    distance_covered_km: number;
    remaining_km: number;
    eta_minutes: number;
    avg_speed_kmh: number;
    estimated_arrival?: string;
    raw_points_count: number;
    source: string;
    remaining_source: string;
    computed_at: string;
}

export function haversineMeters(a: LatLng, b: LatLng): number {
    const R = 6371000;
    const dLat = ((b.lat - a.lat) * Math.PI) / 180;
    const dLng = ((b.lng - a.lng) * Math.PI) / 180;
    const s =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((a.lat * Math.PI) / 180) *
            Math.cos((b.lat * Math.PI) / 180) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

export function computeBearing(from: LatLng, to: LatLng): number {
    const phi1 = (from.lat * Math.PI) / 180;
    const phi2 = (to.lat * Math.PI) / 180;
    const dLng = ((to.lng - from.lng) * Math.PI) / 180;
    const y = Math.sin(dLng) * Math.cos(phi2);
    const x =
        Math.cos(phi1) * Math.sin(phi2) -
        Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLng);
    const deg = (Math.atan2(y, x) * 180) / Math.PI;
    return (deg + 360) % 360;
}

function toLatLngArray(coords?: [number, number][]): LatLng[] {
    if (!coords?.length) return [];
    return coords.map(([lat, lng]) => ({ lat, lng }));
}

interface UseRouteGeometryOptions {
    mode: "admin" | "public";
    orderId?: number | null;
    numPackage?: string | null;
    livePoint?: LatLng | null;
    enabled?: boolean;
    pollIntervalMs?: number;
}

export function useRouteGeometry({
    mode,
    orderId,
    numPackage,
    livePoint,
    enabled = true,
    pollIntervalMs = 30000,
}: UseRouteGeometryOptions) {
    const [data, setData] = useState<RouteGeometryData | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const lastFetchRef = useRef<{
        key: string;
        at: number;
        point: LatLng | null;
    }>({ key: "", at: 0, point: null });

    const targetKey =
        mode === "admin"
            ? orderId
                ? `admin:${orderId}`
                : ""
            : numPackage
            ? `public:${numPackage}`
            : "";

    const fetchGeometry = useCallback(
        async (force = false) => {
            if (!enabled || !targetKey) {
                setData(null);
                return;
            }
            const now = Date.now();
            if (!force && lastFetchRef.current.key === targetKey && now - lastFetchRef.current.at < 8000) {
                return;
            }
            lastFetchRef.current = {
                key: targetKey,
                at: now,
                point: livePoint ?? null,
            };

            setIsLoading(true);
            try {
                let payload: RouteGeometryData | null = null;
                if (mode === "admin" && orderId) {
                    const res = await api.get(`/routing/order/${orderId}/geometry`);
                    payload = res.data?.data ?? null;
                } else if (mode === "public" && numPackage) {
                    const res = await fetch(
                        `${API_BASE_URL}/public/tracking/${encodeURIComponent(numPackage)}/geometry`
                    );
                    if (res.ok) {
                        const json = await res.json();
                        payload = json?.data ?? null;
                    }
                }
                if (payload && lastFetchRef.current.key === targetKey) {
                    setData(payload);
                }
            } catch {
                // Keep previous geometry gracefully when OSRM or network is momentarily unavailable
            } finally {
                setIsLoading(false);
            }
        },
        [enabled, targetKey, mode, orderId, numPackage, livePoint]
    );

    // Fetch immediately whenever target order/package changes
    useEffect(() => {
        if (!enabled || !targetKey) {
            setData(null);
            lastFetchRef.current = { key: "", at: 0, point: null };
            return;
        }
        if (lastFetchRef.current.key !== targetKey) {
            setData(null);
            void fetchGeometry(true);
        }
    }, [enabled, targetKey, fetchGeometry]);

    // Re-fetch when live vehicle advances >= 30 m (throttled to avoid hammering OSRM)
    useEffect(() => {
        if (!enabled || !targetKey || !livePoint) return;
        const prev = lastFetchRef.current;
        if (prev.key !== targetKey) return;
        if (!prev.point || haversineMeters(prev.point, livePoint) >= 30) {
            void fetchGeometry(false);
        }
    }, [enabled, targetKey, livePoint?.lat, livePoint?.lng, fetchGeometry]);

    // Periodic refresh while active
    useEffect(() => {
        if (!enabled || !targetKey || pollIntervalMs <= 0) return;
        const timer = window.setInterval(() => {
            void fetchGeometry(true);
        }, pollIntervalMs);
        return () => window.clearInterval(timer);
    }, [enabled, targetKey, pollIntervalMs, fetchGeometry]);

    return {
        geometry: data,
        traveledPath: toLatLngArray(data?.traveled_path),
        remainingPath: toLatLngArray(data?.remaining_path),
        snappedPosition: data?.snapped_position ?? null,
        bearing: data?.bearing ?? 0,
        origin: data?.origin ?? null,
        destination: data?.destination ?? null,
        stops: data?.stops ?? [],
        isLoading,
        refetch: () => fetchGeometry(true),
    };
}
