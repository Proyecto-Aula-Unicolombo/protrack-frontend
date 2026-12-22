"use client";

import { useState, useEffect, useCallback, useRef } from 'react';
import { API_BASE_URL } from '@/lib/apiClient';
import { useWebSocket, type WebSocketMessage } from '@/modules/shared/hooks/useWebSocket';

export interface TrackingPoint {
    latitude: number;
    longitude: number;
    timestamp: string;
    speed_kmh?: number;
}

export interface TrackingTimelineItem {
    status: string;
    title: string;
    description: string;
    timestamp: string;
    completed: boolean;
}

export interface PublicTrackingData {
    package_id: number;
    num_package: string;
    order_id?: number;
    status: string;
    order_status?: string;
    type_service?: string;
    sender_name?: string;
    origin: string;
    destination: string;
    instructions?: string;
    receiver_name: string;
    receiver_phone: string;
    is_fragile: boolean;
    weight?: number;
    current_location?: TrackingPoint | null;
    origin_coords?: { latitude: number; longitude: number };
    destination_coords?: { latitude: number; longitude: number };
    estimated_delivery_at?: string;
    estimated_distance_km?: number;
    estimated_duration_min?: number;
    tracking_history: TrackingPoint[];
    timeline: TrackingTimelineItem[];
    pod?: {
        verified: boolean;
        photo_url: string;
        has_signature: boolean;
        evidence_hash?: string;
        observation?: string;
        delivered_at?: string;
    } | null;
    ws_token?: string;
}

export function useOrderTracking(numPackage: string) {
    const [data, setData] = useState<PublicTrackingData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchTracking = useCallback(async (reconnect = false) => {
        if (!numPackage) {
            setError('Número de guía inválido');
            setIsLoading(false);
            return;
        }
        try {
            setIsLoading(true);
            setError(null);
            const res = await fetch(`${API_BASE_URL}/public/tracking/${encodeURIComponent(numPackage)}`);
            if (!res.ok) {
                if (res.status === 404) {
                    throw new Error(`No encontramos ningún paquete con la guía "${numPackage}".`);
                }
                throw new Error('No se pudo consultar el seguimiento en este momento.');
            }
            const json = await res.json();
            if (!json?.data) {
                throw new Error('Respuesta de seguimiento inválida');
            }
            const snapshot = json.data as PublicTrackingData;
            setData(previous => {
                if (!reconnect || !previous || previous.order_id !== snapshot.order_id) return snapshot;
                const next = { ...snapshot, ws_token: previous.ws_token };
                if (previous.current_location && (!next.current_location || Date.parse(previous.current_location.timestamp) > Date.parse(next.current_location.timestamp))) {
                    next.current_location = previous.current_location;
                    next.tracking_history = previous.tracking_history;
                }
                return next;
            });
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error desconocido');
            setData(null);
        } finally {
            setIsLoading(false);
        }
    }, [numPackage]);

    useEffect(() => {
        fetchTracking();
    }, [fetchTracking]);

    const handleWSMessage = useCallback((msg: WebSocketMessage) => {
        if (msg.type === 'track_update' && msg.payload) {
            const p = msg.payload as { order_id: number; latitude: number; longitude: number; timestamp: string; speed_kmh?: number };
            setData((prev) => {
                if (!prev || prev.order_id !== p.order_id) return prev;
                if (prev.current_location && Date.parse(prev.current_location.timestamp) >= Date.parse(p.timestamp)) return prev;
                const pt: TrackingPoint = {
                    latitude: p.latitude,
                    longitude: p.longitude,
                    timestamp: p.timestamp,
                    speed_kmh: p.speed_kmh,
                };
                return {
                    ...prev,
                    current_location: pt,
                    tracking_history: [pt, ...(prev.tracking_history || [])],
                };
            });
        } else if (msg.type === 'delivery_update') {
            fetchTracking();
        }
    }, [fetchTracking]);

    const disconnected = useRef(false);
    const { isConnected } = useWebSocket({
        onDisconnect: () => { disconnected.current = true; },
        onConnect: () => {
            if (disconnected.current) void fetchTracking(true);
            disconnected.current = false;
        },
        token: data?.ws_token || null,
        orderIds: data?.order_id ? [data.order_id] : undefined,
        enabled: Boolean(data?.ws_token && data?.order_id && data?.status !== 'entregado' && data?.status !== 'cancelado'),
        onMessage: handleWSMessage,
    });

    return {
        tracking: data,
        isLoading,
        error,
        isLiveConnected: isConnected,
        refetch: () => fetchTracking(),
    };
}
