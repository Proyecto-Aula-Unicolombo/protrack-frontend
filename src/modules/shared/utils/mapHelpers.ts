import React from 'react';

export interface MapMarker {
    id: string;
    position: { lat: number; lng: number };
    title?: string;
    icon?: string;
    type: 'incident' | 'driver' | 'vehicle' | 'delivery';
    data?: unknown;
    infoContent?: React.ReactNode;
}

export function calculateDistance(
    point1: { lat: number; lng: number },
    point2: { lat: number; lng: number }
): number {
    const R = 6371;
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLng = (point2.lng - point1.lng) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

export function getMapBounds(markers: MapMarker[]): {
    center: { lat: number; lng: number };
    zoom: number;
} {
    if (markers.length === 0) {
        return { center: { lat: 10.3910, lng: -75.4794 }, zoom: 13 };
    }

    const lats = markers.map(m => m.position.lat);
    const lngs = markers.map(m => m.position.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const center = {
        lat: (minLat + maxLat) / 2,
        lng: (minLng + maxLng) / 2,
    };

    const maxDiff = Math.max(maxLat - minLat, maxLng - minLng);
    let zoom = 13;
    if (maxDiff > 0.1) zoom = 10;
    else if (maxDiff > 0.05) zoom = 11;
    else if (maxDiff > 0.02) zoom = 12;
    else if (maxDiff > 0.01) zoom = 13;
    else zoom = 14;

    return { center, zoom };
}
