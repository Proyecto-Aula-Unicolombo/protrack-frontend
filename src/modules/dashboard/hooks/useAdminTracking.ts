"use client";

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/apiClient';
import { useAuthStore } from '@/modules/auth/login/store/authStore';
import { useWebSocket, type WebSocketMessage } from '@/modules/shared/hooks/useWebSocket';

export interface ActiveDriver {
    deviceOnline?: boolean;
    orderId: number;
    driverId: number;
    driverName: string;
    vehiclePlate?: string;
    typeService?: string;
    location: {
        lat: number;
        lng: number;
    };
    timestamp: string;
    status: string;
    speedKmh?: number;
    totalPackages?: number;
    deliveredPackages?: number;
}

export interface TrackHistoryPoint {
    latitude: number;
    longitude: number;
    timestamp: string;
}

export interface OrderETAData {
    order_id: number;
    distance_covered_km: number;
    remaining_km: number;
    avg_speed_kmh: number;
    eta_minutes: number;
    estimated_arrival: string;
}

export function useAdminTracking() {
    const token = useAuthStore((s) => s.token);
    const [waitingForGPS, setWaitingForGPS] = useState<number[]>([]);
    const [activeDrivers, setActiveDrivers] = useState<Map<number, ActiveDriver>>(new Map());
    const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
    const [routeHistory, setRouteHistory] = useState<TrackHistoryPoint[]>([]);
    const [selectedETA, setSelectedETA] = useState<OrderETAData | null>(null);
    const [resolvedAddress, setResolvedAddress] = useState<string>('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchActiveOrders = useCallback(async () => {
        try {

            setError(null);
            const res = await api.get('/admin/tracking/active-orders');
            const orders = res.data?.data || [];

            const waiting: number[] = [];
            const nextMap = new Map<number, ActiveDriver>();
            for (const o of orders) {
                if (!o.last_location) {
                    if (o.device_online) waiting.push(o.order_id);
                    continue;
                }
                nextMap.set(o.order_id, {
                    orderId: o.order_id,
                    deviceOnline: o.device_online,
                    driverId: o.driver_id || 0,
                    driverName: o.driver_name || `Conductor #${o.driver_id || 0}`,
                    vehiclePlate: o.vehicle_plate,
                    typeService: o.type_service,
                    location: {
                        lat: o.last_location.latitude,
                        lng: o.last_location.longitude,
                    },
                    timestamp: o.last_location.timestamp,
                    status: o.status,
                    speedKmh: o.speed_kmh,
                    totalPackages: o.total_packages,
                    deliveredPackages: o.delivered_packages,
                });
            }
            setWaitingForGPS(waiting);
            setActiveDrivers(previous => {
                for (const [id, entry] of nextMap) {
                    const current = previous.get(id);
                    if (current && current.driverId === entry.driverId && Date.parse(current.timestamp) > Date.parse(entry.timestamp))
                        nextMap.set(id, { ...current, deviceOnline: entry.deviceOnline });
                }
                return nextMap;
            });
        } catch {
            setError('No se pudieron cargar las órdenes activas');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchActiveOrders();
    }, [fetchActiveOrders]);

    // Fetch polyline route history + dynamic ETA + reverse geocoded address when an order is selected
    useEffect(() => {
        if (!selectedOrderId) {
            setRouteHistory([]);
            setSelectedETA(null);
            setResolvedAddress('');
            return;
        }
        let cancelled = false;
        (async () => {
            try {
                const [tracksRes, etaRes] = await Promise.all([
                    api.get(`/tracks/order/${selectedOrderId}`),
                    api.get(`/routing/order/${selectedOrderId}/eta`).catch(() => null),
                ]);
                if (cancelled) return;
                const pts: TrackHistoryPoint[] = tracksRes.data?.data?.tracks || [];
                setRouteHistory(pts);
                if (etaRes?.data?.data) {
                    setSelectedETA(etaRes.data.data);
                }
                const latest = pts[0];
                if (latest) {
                    const geoRes = await api
                        .get(`/routing/reverse?lat=${latest.latitude}&lng=${latest.longitude}`)
                        .catch(() => null);
                    if (!cancelled && geoRes?.data?.data?.display_name) {
                        setResolvedAddress(geoRes.data.data.display_name);
                    }
                }
            } catch {
                // ignore
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [selectedOrderId]);

    const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
        if (message.type !== 'track_update' || !message.payload) return;
        const p = message.payload as {
            order_id: number;
            driver_id?: number;
            driver_name?: string;
            order_status?: string;
            latitude: number;
            longitude: number;
            speed_kmh?: number;
            timestamp: string;
        };
        if (!p.order_id) return;

        setWaitingForGPS(prev => prev.filter(id => id !== p.order_id));
        setActiveDrivers((prev) => {
            const next = new Map(prev);
            const existing = prev.get(p.order_id);
            if (existing && Date.parse(existing.timestamp) >= Date.parse(p.timestamp)) return prev;
            next.set(p.order_id, {
                orderId: p.order_id,
                deviceOnline: existing?.deviceOnline,
                driverId: p.driver_id ?? existing?.driverId ?? 0,
                driverName: p.driver_name || existing?.driverName || `Orden #${p.order_id}`,
                vehiclePlate: existing?.vehiclePlate,
                typeService: existing?.typeService,
                status: p.order_status || existing?.status || 'en camino',
                speedKmh: p.speed_kmh ?? existing?.speedKmh,
                totalPackages: existing?.totalPackages,
                deliveredPackages: existing?.deliveredPackages,
                location: { lat: p.latitude, lng: p.longitude },
                timestamp: p.timestamp,
            });
            return next;
        });

        setRouteHistory((prev) => {
            if (selectedOrderId !== p.order_id || (prev[0] && Date.parse(prev[0].timestamp) >= Date.parse(p.timestamp))) return prev;
            return [{ latitude: p.latitude, longitude: p.longitude, timestamp: p.timestamp }, ...prev];
        });
    }, [selectedOrderId]);

    const { isConnected, reconnect } = useWebSocket({
        token,
        enabled: Boolean(token),
        onMessage: handleWebSocketMessage,
    });

    useEffect(() => {
        if (isConnected) void fetchActiveOrders();
        const timer = window.setInterval(fetchActiveOrders, 60000);
        return () => window.clearInterval(timer);
    }, [isConnected, fetchActiveOrders]);

    return {
        waitingForGPS,
        activeDrivers: Array.from(activeDrivers.values()),
        selectedOrderId,
        setSelectedOrderId,
        routeHistory,
        selectedETA,
        resolvedAddress,
        isConnected,
        isLoading,
        error,
        refetch: fetchActiveOrders,
        reconnect,
    };
}
