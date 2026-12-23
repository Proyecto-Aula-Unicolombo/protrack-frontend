"use client";

import dynamic from "next/dynamic";
import { GoogleMap as ReactGoogleMap, LoadScript, Marker as GMarker, Polyline as GPolyline } from "@react-google-maps/api";

export type MapMarkerKind = "vehicle" | "origin" | "destination" | "stop" | "incident" | "waypoint";
export type MapStyleKey = "liberty" | "positron" | "bright";

export interface MapMarkerItem {
    id: string | number;
    position: { lat: number; lng: number };
    title?: string;
    subtitle?: string;
    badge?: string;
    label?: string;
    kind?: MapMarkerKind;
    heading?: number;
    pulse?: boolean;
    primary?: boolean;
    excludeFromFit?: boolean;
    color?: "blue" | "red" | "green" | "amber" | "slate";
    onClick?: () => void;
}

export interface HybridMapProps {
    center?: { lat: number; lng: number };
    zoom?: number;
    height?: string;
    markers?: MapMarkerItem[];
    /** Single route polyline (used by VRP optimizer or when split paths aren't provided). */
    routePath?: { lat: number; lng: number }[];
    /** Map-matched traveled GPS path rendered in subtle dashed slate beneath street labels. */
    traveledPath?: { lat: number; lng: number }[];
    /** Active remaining road path rendered in vibrant blue casing + directional chevrons. */
    remainingPath?: { lat: number; lng: number }[];
    className?: string;
    /** Changing this key triggers a one-time camera fitBounds without resetting zoom on live pings. */
    fitKey?: string | number;
    defaultStyle?: MapStyleKey;
    showControls?: boolean;
    showStyleSwitcher?: boolean;
    showLegend?: boolean;
    snappedSource?: string;
}

// Cartagena de Indias default center (ProTrack Colombia base market)
const DEFAULT_CENTER = { lat: 10.3910, lng: -75.4794 };

const MapLibreMap = dynamic(
    () => import("./MapLibreMap").then((mod) => mod.MapLibreMap),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full min-h-[240px] w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-xs font-medium text-slate-500 animate-pulse">
                Cargando mapa vectorial...
            </div>
        ),
    }
);

/**
 * HybridMap uses MapLibre GL JS + OpenFreeMap vector tiles + OSRM road geometry by default
 * (zero cost, no API key required, crisp WebGL roads with labels rendered over routes).
 * Google Maps remains available when NEXT_PUBLIC_MAP_PROVIDER=google and
 * NEXT_PUBLIC_GOOGLE_MAPS_API_KEY are explicitly configured.
 */
export function HybridMap(props: HybridMapProps) {
    const provider = (process.env.NEXT_PUBLIC_MAP_PROVIDER || "maplibre").toLowerCase();
    const googleKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

    if (provider === "google" && googleKey) {
        const center = props.center ?? DEFAULT_CENTER;
        const traveled = props.traveledPath ?? [];
        const remaining = props.remainingPath ?? [];
        const single = props.routePath ?? [];
        return (
            <div
                style={{ height: props.height ?? "460px" }}
                className={`w-full rounded-xl overflow-hidden border border-slate-200 ${props.className ?? ""}`}
            >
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
                        {traveled.length >= 2 && (
                            <GPolyline
                                path={traveled}
                                options={{ strokeColor: "#475569", strokeWeight: 4, strokeOpacity: 0.75 }}
                            />
                        )}
                        {remaining.length >= 2 && (
                            <>
                                <GPolyline
                                    path={remaining}
                                    options={{ strokeColor: "#1e3a8a", strokeWeight: 8, strokeOpacity: 0.9 }}
                                />
                                <GPolyline
                                    path={remaining}
                                    options={{ strokeColor: "#2563eb", strokeWeight: 5, strokeOpacity: 1 }}
                                />
                            </>
                        )}
                        {traveled.length < 2 && remaining.length < 2 && single.length >= 2 && (
                            <>
                                <GPolyline
                                    path={single}
                                    options={{ strokeColor: "#1e3a8a", strokeWeight: 8, strokeOpacity: 0.9 }}
                                />
                                <GPolyline
                                    path={single}
                                    options={{ strokeColor: "#2563eb", strokeWeight: 5, strokeOpacity: 1 }}
                                />
                            </>
                        )}
                    </ReactGoogleMap>
                </LoadScript>
            </div>
        );
    }

    return (
        <div style={{ height: props.height ?? "460px" }} className="w-full">
            <MapLibreMap {...props} height="100%" />
        </div>
    );
}
