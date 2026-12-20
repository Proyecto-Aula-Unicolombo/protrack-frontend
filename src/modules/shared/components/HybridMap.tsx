"use client";

import { useEffect, useRef, useState } from "react";
import { GoogleMap as ReactGoogleMap, LoadScript, Marker as GMarker, Polyline as GPolyline } from "@react-google-maps/api";

export interface MapMarkerItem {
    id: string | number;
    position: { lat: number; lng: number };
    title?: string;
    subtitle?: string;
    color?: "blue" | "red" | "green" | "amber" | "slate";
    onClick?: () => void;
}

export interface HybridMapProps {
    center?: { lat: number; lng: number };
    zoom?: number;
    height?: string;
    markers?: MapMarkerItem[];
    routePath?: { lat: number; lng: number }[];
    className?: string;
}

// Cartagena de Indias default center (ProTrack Colombia base market)
const DEFAULT_CENTER = { lat: 10.3910, lng: -75.4794 };

interface LeafletGlobal {
    map: (el: HTMLElement, opts?: Record<string, unknown>) => LeafletMapInstance;
    tileLayer: (url: string, opts?: Record<string, unknown>) => { addTo: (m: LeafletMapInstance) => void };
    circleMarker: (latlng: [number, number], opts?: Record<string, unknown>) => LeafletLayer;
    polyline: (latlngs: [number, number][], opts?: Record<string, unknown>) => LeafletLayer;
    layerGroup: () => LeafletLayerGroup;
    latLngBounds: (pts: [number, number][]) => unknown;
}

interface LeafletLayer {
    bindPopup: (html: string) => LeafletLayer;
    on: (ev: string, fn: () => void) => LeafletLayer;
    addTo: (target: unknown) => LeafletLayer;
}

interface LeafletLayerGroup {
    addTo: (m: LeafletMapInstance) => LeafletLayerGroup;
    clearLayers: () => void;
}

interface LeafletMapInstance {
    setView: (latlng: [number, number], zoom: number) => LeafletMapInstance;
    fitBounds: (bounds: unknown, opts?: Record<string, unknown>) => void;
    remove: () => void;
}

const MARKER_HEX: Record<string, string> = {
    blue: "#2563eb",
    red: "#dc2626",
    green: "#16a34a",
    amber: "#d97706",
    slate: "#475569",
};

let leafletPromise: Promise<LeafletGlobal> | null = null;

function loadLeafletFromCDN(): Promise<LeafletGlobal> {
    if (typeof window === "undefined") {
        return Promise.reject(new Error("SSR"));
    }
    const w = window as unknown as { L?: LeafletGlobal };
    if (w.L) return Promise.resolve(w.L);
    if (leafletPromise) return leafletPromise;

    leafletPromise = new Promise((resolve, reject) => {
        if (!document.getElementById("protrack-leaflet-css")) {
            const link = document.createElement("link");
            link.id = "protrack-leaflet-css";
            link.rel = "stylesheet";
            link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
            document.head.appendChild(link);
        }

        const script = document.createElement("script");
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.async = true;
        script.onload = () => {
            if (w.L) resolve(w.L);
            else reject(new Error("Leaflet failed to initialize"));
        };
        script.onerror = () => reject(new Error("Failed to load Leaflet"));
        document.body.appendChild(script);
    });

    return leafletPromise;
}

function OpenStreetMapView({
    center = DEFAULT_CENTER,
    zoom = 13,
    height = "460px",
    markers = [],
    routePath = [],
    className = "",
}: HybridMapProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<LeafletMapInstance | null>(null);
    const layerGroupRef = useRef<LeafletLayerGroup | null>(null);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        let cancelled = false;
        loadLeafletFromCDN()
            .then((L) => {
                if (cancelled || !containerRef.current || mapRef.current) return;
                const map = L.map(containerRef.current, { zoomControl: true }).setView(
                    [center.lat, center.lng],
                    zoom
                );
                L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                    attribution: "&copy; OpenStreetMap contributors · ProTrack",
                    maxZoom: 19,
                }).addTo(map);
                mapRef.current = map;
                layerGroupRef.current = L.layerGroup().addTo(map);
            })
            .catch(() => {
                if (!cancelled) setLoadError(true);
            });

        return () => {
            cancelled = true;
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
                layerGroupRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        const w = typeof window !== "undefined" ? (window as unknown as { L?: LeafletGlobal }) : {};
        const L = w.L;
        const map = mapRef.current;
        const group = layerGroupRef.current;
        if (!L || !map || !group) return;

        group.clearLayers();
        const allPts: [number, number][] = [];

        if (routePath.length >= 2) {
            const pts: [number, number][] = routePath.map((p) => [p.lat, p.lng]);
            L.polyline(pts, { color: "#2563eb", weight: 4, opacity: 0.85 }).addTo(group);
            allPts.push(...pts);
        }

        markers.forEach((m) => {
            const hex = MARKER_HEX[m.color ?? "blue"] ?? "#2563eb";
            const cm = L.circleMarker([m.position.lat, m.position.lng], {
                radius: 9,
                fillColor: hex,
                color: "#ffffff",
                weight: 2.5,
                opacity: 1,
                fillOpacity: 0.95,
            }).addTo(group);

            if (m.title || m.subtitle) {
                const safeTitle = (m.title ?? "").replace(/</g, "&lt;");
                const safeSub = (m.subtitle ?? "").replace(/</g, "&lt;");
                cm.bindPopup(`<strong>${safeTitle}</strong>${safeSub ? `<br/><span>${safeSub}</span>` : ""}`);
            }
            if (m.onClick) {
                cm.on("click", m.onClick);
            }
            allPts.push([m.position.lat, m.position.lng]);
        });

        if (allPts.length > 1) {
            map.fitBounds(L.latLngBounds(allPts), { padding: [36, 36], maxZoom: 16 });
        } else if (allPts.length === 1) {
            map.setView(allPts[0], zoom);
        } else {
            map.setView([center.lat, center.lng], zoom);
        }
    }, [markers, routePath, center.lat, center.lng, zoom]);

    if (loadError) {
        return (
            <div
                style={{ height }}
                className={`flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-6 text-center ${className}`}
            >
                <p className="text-sm font-semibold text-slate-700">
                    Mapa OpenStreetMap temporalmente sin conexión
                </p>
                <p className="mt-1 text-xs text-slate-500">
                    Centro: {center.lat.toFixed(4)}, {center.lng.toFixed(4)} · {markers.length} marcadores · {routePath.length} puntos GPS
                </p>
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            style={{ height }}
            className={`w-full rounded-xl overflow-hidden border border-slate-200 z-0 ${className}`}
        />
    );
}

/**
 * HybridMap uses OpenStreetMap + Leaflet by default (zero cost, ODbL compliant)
 * and automatically switches to Google Maps API when NEXT_PUBLIC_MAP_PROVIDER=google
 * and NEXT_PUBLIC_GOOGLE_MAPS_API_KEY are configured.
 */
export function HybridMap(props: HybridMapProps) {
    const provider = process.env.NEXT_PUBLIC_MAP_PROVIDER || "osm";
    const googleKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

    if (provider === "google" && googleKey) {
        const center = props.center ?? DEFAULT_CENTER;
        return (
            <div style={{ height: props.height ?? "460px" }} className={`w-full rounded-xl overflow-hidden ${props.className ?? ""}`}>
                <LoadScript googleMapsApiKey={googleKey}>
                    <ReactGoogleMap
                        mapContainerStyle={{ width: "100%", height: "100%" }}
                        center={center}
                        zoom={props.zoom ?? 13}
                    >
                        {(props.markers ?? []).map((m) => (
                            <GMarker
                                key={m.id}
                                position={m.position}
                                title={m.title}
                                onClick={m.onClick}
                            />
                        ))}
                        {(props.routePath ?? []).length >= 2 && (
                            <GPolyline
                                path={props.routePath}
                                options={{ strokeColor: "#2563eb", strokeWeight: 4, strokeOpacity: 0.85 }}
                            />
                        )}
                    </ReactGoogleMap>
                </LoadScript>
            </div>
        );
    }

    return <OpenStreetMapView {...props} />;
}
