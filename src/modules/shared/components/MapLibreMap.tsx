"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Map as MapLibreInstance,
    Marker as MapLibreMarker,
    Popup as MapLibrePopup,
    NavigationControl,
    setWorkerUrl,
    type GeoJSONSource,
    type LngLatBoundsLike,
    type StyleSpecification,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { HybridMapProps, MapMarkerItem, MapStyleKey } from "./HybridMap";
import { computeBearing, haversineMeters } from "@/modules/shared/hooks/useRouteGeometry";

// Explicitly point MapLibre GL v6 worker to self-hosted /public script so Next.js 15 / Turbopack loads it cleanly
if (typeof window !== "undefined") {
    setWorkerUrl("/maplibre-gl-worker.js");
}

const DEFAULT_CENTER = { lat: 10.3910, lng: -75.4794 };

const VECTOR_STYLES: Record<MapStyleKey, { label: string; url: string }> = {
    liberty: {
        label: "Calles",
        url: "https://tiles.openfreemap.org/styles/liberty",
    },
    positron: {
        label: "Claro",
        url: "https://tiles.openfreemap.org/styles/positron",
    },
    bright: {
        label: "Brillante",
        url: "https://tiles.openfreemap.org/styles/bright",
    },
};

const OSM_RASTER_FALLBACK_STYLE: StyleSpecification = {
    version: 8,
    sources: {
        "osm-raster": {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "&copy; OpenStreetMap contributors · ProTrack",
            maxzoom: 19,
        },
    },
    layers: [
        {
            id: "osm-raster-layer",
            type: "raster",
            source: "osm-raster",
        },
    ],
};

const MARKER_HEX: Record<string, string> = {
    blue: "#2563eb",
    red: "#dc2626",
    green: "#16a34a",
    amber: "#d97706",
    slate: "#334155",
};

const SRC_TRAVELED = "protrack-traveled-src";
const SRC_REMAINING = "protrack-remaining-src";
const SRC_PLANNED = "protrack-planned-src";
const IMG_CHEVRON = "protrack-route-chevron";

const ROUTE_LAYER_IDS = [
    "protrack-traveled-casing",
    "protrack-traveled-core",
    "protrack-planned-glow",
    "protrack-planned-casing",
    "protrack-planned-core",
    "protrack-planned-sheen",
    "protrack-planned-arrows",
    "protrack-remaining-glow",
    "protrack-remaining-casing",
    "protrack-remaining-core",
    "protrack-remaining-sheen",
    "protrack-remaining-arrows",
];

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function emptyLineFeature(): GeoJSON.FeatureCollection {
    return { type: "FeatureCollection", features: [] };
}

function toLineFeature(pts: { lat: number; lng: number }[]): GeoJSON.FeatureCollection {
    if (pts.length < 2) return emptyLineFeature();
    return {
        type: "FeatureCollection",
        features: [
            {
                type: "Feature",
                properties: {},
                geometry: {
                    type: "LineString",
                    coordinates: pts.map((p) => [p.lng, p.lat]),
                },
            },
        ],
    };
}

function createChevronImageData(): { width: number; height: number; data: Uint8Array } | null {
    if (typeof document === "undefined") return null;
    const size = 32;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.clearRect(0, 0, size, size);

    // Subtle dark shadow for contrast against bright inner ribbon
    ctx.beginPath();
    ctx.moveTo(10, 6);
    ctx.lineTo(22, 16);
    ctx.lineTo(10, 26);
    ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    // Crisp white directional chevron (points right along +X line direction)
    ctx.beginPath();
    ctx.moveTo(10, 6);
    ctx.lineTo(22, 16);
    ctx.lineTo(10, 26);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();

    const img = ctx.getImageData(0, 0, size, size);
    return { width: size, height: size, data: new Uint8Array(img.data.buffer) };
}

/**
 * Finds the first road/street/place label symbol layer so routes sit
 * realistically ON the asphalt with street names rendered cleanly ON TOP.
 */
function findRouteBeforeLayerId(map: MapLibreInstance): string | undefined {
    const layers = map.getStyle()?.layers ?? [];
    const preferredIds = [
        "highway-name-path",
        "highway-name-minor",
        "highway-name-major",
        "highway_name_other",
        "highway_name_motorway",
        "road_label",
        "waterway_line_label",
        "label_other",
    ];
    for (const id of preferredIds) {
        if (layers.some((l) => l.id === id)) return id;
    }
    const labelSymbol = layers.find(
        (l) =>
            l.type === "symbol" &&
            (l.id.includes("name") || l.id.includes("label") || l.id.includes("road") || l.id.includes("street"))
    );
    if (labelSymbol) return labelSymbol.id;
    const anyTextSymbol = layers.find(
        (l) => l.type === "symbol" && Boolean((l.layout as Record<string, unknown> | undefined)?.["text-field"])
    );
    return anyTextSymbol?.id;
}

function ensureRouteLayers(map: MapLibreInstance): void {
    if (!map.hasImage(IMG_CHEVRON)) {
        const chevron = createChevronImageData();
        if (chevron) {
            map.addImage(IMG_CHEVRON, chevron, { pixelRatio: 2 });
        }
    }

    // Lightly soften 3D buildings so roads and street routes stay crisp when pitched
    if (map.getLayer("building-3d")) {
        try {
            map.setPaintProperty("building-3d", "fill-extrusion-opacity", 0.78);
        } catch {
            // ignore if style property differs
        }
    }

    const beforeId = findRouteBeforeLayerId(map);

    if (!map.getSource(SRC_TRAVELED)) {
        map.addSource(SRC_TRAVELED, { type: "geojson", data: emptyLineFeature() });
    }
    if (!map.getSource(SRC_PLANNED)) {
        map.addSource(SRC_PLANNED, { type: "geojson", data: emptyLineFeature() });
    }
    if (!map.getSource(SRC_REMAINING)) {
        map.addSource(SRC_REMAINING, { type: "geojson", data: emptyLineFeature() });
    }

    const add = (layer: Parameters<MapLibreInstance["addLayer"]>[0]) => {
        if (!map.getLayer(layer.id)) {
            map.addLayer(layer, beforeId);
        }
    };

    // 1. Traveled path (snapped past route: muted slate dashed ribbon with crisp white casing)
    add({
        id: "protrack-traveled-casing",
        type: "line",
        source: SRC_TRAVELED,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#ffffff",
            "line-opacity": 0.9,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 5, 14, 7.5, 17, 10],
        },
    });
    add({
        id: "protrack-traveled-core",
        type: "line",
        source: SRC_TRAVELED,
        layout: { "line-cap": "butt", "line-join": "round" },
        paint: {
            "line-color": "#475569",
            "line-opacity": 0.85,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 2.8, 14, 4.2, 17, 6],
            "line-dasharray": [2.2, 1.5],
        },
    });

    // 2. Planned / single route (VRP optimizer or completed full trace)
    add({
        id: "protrack-planned-glow",
        type: "line",
        source: SRC_PLANNED,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#2563eb",
            "line-opacity": 0.2,
            "line-blur": 4,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 12, 14, 18, 17, 24],
        },
    });
    add({
        id: "protrack-planned-casing",
        type: "line",
        source: SRC_PLANNED,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#1e3a8a",
            "line-opacity": 0.95,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 6.5, 14, 9.5, 17, 13],
        },
    });
    add({
        id: "protrack-planned-core",
        type: "line",
        source: SRC_PLANNED,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#2563eb",
            "line-opacity": 1,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 4, 14, 6.2, 17, 8.8],
        },
    });
    add({
        id: "protrack-planned-sheen",
        type: "line",
        source: SRC_PLANNED,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#60a5fa",
            "line-opacity": 0.75,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.4, 14, 2.2, 17, 3.2],
        },
    });
    if (map.hasImage(IMG_CHEVRON)) {
        add({
            id: "protrack-planned-arrows",
            type: "symbol",
            source: SRC_PLANNED,
            layout: {
                "symbol-placement": "line",
                "symbol-spacing": 68,
                "icon-image": IMG_CHEVRON,
                "icon-size": ["interpolate", ["linear"], ["zoom"], 10, 0.45, 14, 0.62, 17, 0.82],
                "icon-rotation-alignment": "map",
                "icon-pitch-alignment": "map",
                "icon-allow-overlap": true,
                "icon-ignore-placement": true,
            },
        });
    }

    // 3. Remaining active route (highest visual priority: glow + deep navy casing + bright blue core + sheen + chevrons)
    add({
        id: "protrack-remaining-glow",
        type: "line",
        source: SRC_REMAINING,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#2563eb",
            "line-opacity": 0.24,
            "line-blur": 4,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 13, 14, 20, 17, 26],
        },
    });
    add({
        id: "protrack-remaining-casing",
        type: "line",
        source: SRC_REMAINING,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#1e3a8a",
            "line-opacity": 0.96,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 7, 14, 10.5, 17, 14],
        },
    });
    add({
        id: "protrack-remaining-core",
        type: "line",
        source: SRC_REMAINING,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#2563eb",
            "line-opacity": 1,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 4.4, 14, 6.8, 17, 9.4],
        },
    });
    add({
        id: "protrack-remaining-sheen",
        type: "line",
        source: SRC_REMAINING,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#60a5fa",
            "line-opacity": 0.85,
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.5, 14, 2.5, 17, 3.6],
        },
    });
    if (map.hasImage(IMG_CHEVRON)) {
        add({
            id: "protrack-remaining-arrows",
            type: "symbol",
            source: SRC_REMAINING,
            layout: {
                "symbol-placement": "line",
                "symbol-spacing": 62,
                "icon-image": IMG_CHEVRON,
                "icon-size": ["interpolate", ["linear"], ["zoom"], 10, 0.48, 14, 0.66, 17, 0.88],
                "icon-rotation-alignment": "map",
                "icon-pitch-alignment": "map",
                "icon-allow-overlap": true,
                "icon-ignore-placement": true,
            },
        });
    }
}

function buildPopupHtml(m: MapMarkerItem): string {
    const title = escapeHtml(m.title ?? "");
    const subtitle = escapeHtml(m.subtitle ?? "");
    const badge = m.badge ? escapeHtml(m.badge) : "";
    const color = MARKER_HEX[m.color ?? "blue"] ?? "#2563eb";
    return `
        <div style="min-width:150px;max-width:240px;line-height:1.35">
            <div style="display:flex;align-items:center;gap:6px">
                <span style="display:inline-block;width:8px;height:8px;border-radius:9999px;background:${color};flex-shrink:0"></span>
                <strong style="font-size:12px;color:#0f172a">${title}</strong>
            </div>
            ${subtitle ? `<div style="margin-top:4px;font-size:11px;color:#475569">${subtitle}</div>` : ""}
            ${badge ? `<div style="margin-top:6px;display:inline-block;font-size:10px;font-weight:700;padding:2px 7px;border-radius:9999px;background:#eff6ff;color:#1d4ed8">${badge}</div>` : ""}
        </div>
    `;
}

interface MarkerEntry {
    marker: MapLibreMarker;
    root: HTMLDivElement;
    rotator: HTMLDivElement | null;
    pulse: HTMLDivElement | null;
    labelEl: HTMLDivElement | null;
    pos: { lat: number; lng: number };
    heading: number;
    kind: string;
    color: string;
    popupKey: string;
    rafId: number | null;
    onClickRef: { current?: () => void };
}

function createMarkerEntry(m: MapMarkerItem, map: MapLibreInstance): MarkerEntry {
    const kind = m.kind ?? "vehicle";
    const colorKey = m.color ?? (kind === "destination" ? "green" : kind === "origin" ? "slate" : "blue");
    const hex = MARKER_HEX[colorKey] ?? "#2563eb";
    const heading = m.heading ?? 0;

    // Never override `position` on the MapLibre Marker root element —
    // `.maplibregl-marker` requires `position: absolute` so `translate()` places it accurately.
    const root = document.createElement("div");
    root.style.cursor = m.onClick || m.title ? "pointer" : "default";
    root.style.userSelect = "none";

    const inner = document.createElement("div");
    inner.style.position = "relative";
    inner.style.display = "flex";
    inner.style.alignItems = "center";
    inner.style.justifyContent = "center";
    root.appendChild(inner);

    let rotator: HTMLDivElement | null = null;
    let pulse: HTMLDivElement | null = null;
    let labelEl: HTMLDivElement | null = null;

    if (kind === "vehicle") {
        inner.style.width = "40px";
        inner.style.height = "40px";

        pulse = document.createElement("div");
        pulse.className = "protrack-vehicle-pulse";
        pulse.style.backgroundColor = hex;
        pulse.style.display = m.pulse ? "block" : "none";
        inner.appendChild(pulse);

        rotator = document.createElement("div");
        rotator.style.width = "34px";
        rotator.style.height = "34px";
        rotator.style.borderRadius = "9999px";
        rotator.style.backgroundColor = "#ffffff";
        rotator.style.boxShadow = "0 6px 16px rgba(15, 23, 42, 0.28), 0 0 0 2px rgba(255,255,255,0.9)";
        rotator.style.display = "flex";
        rotator.style.alignItems = "center";
        rotator.style.justifyContent = "center";
        rotator.style.position = "relative";
        rotator.style.zIndex = "2";
        rotator.style.transition = "background-color 180ms ease";
        rotator.style.transform = `rotate(${heading}deg)`;

        // Directional navigation arrow SVG inside white puck
        rotator.innerHTML = `
            <div style="width:26px;height:26px;border-radius:9999px;background:${hex};display:flex;align-items:center;justify-content:center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 2.5L20 20.5L12 16.5L4 20.5L12 2.5Z" fill="#ffffff" stroke="#ffffff" stroke-width="1" stroke-linejoin="round"/>
                </svg>
            </div>
        `;
        inner.appendChild(rotator);

        if (m.label) {
            labelEl = document.createElement("div");
            labelEl.textContent = m.label;
            labelEl.style.position = "absolute";
            labelEl.style.top = "-22px";
            labelEl.style.left = "50%";
            labelEl.style.transform = "translateX(-50%)";
            labelEl.style.whiteSpace = "nowrap";
            labelEl.style.padding = "2px 7px";
            labelEl.style.borderRadius = "9999px";
            labelEl.style.fontSize = "10px";
            labelEl.style.fontWeight = "700";
            labelEl.style.color = "#0f172a";
            labelEl.style.background = "rgba(255,255,255,0.96)";
            labelEl.style.border = "1px solid rgba(15,23,42,0.12)";
            labelEl.style.boxShadow = "0 4px 10px rgba(15,23,42,0.14)";
            labelEl.style.zIndex = "3";
            labelEl.style.pointerEvents = "none";
            inner.appendChild(labelEl);
        }
    } else if (kind === "origin") {
        inner.style.width = "22px";
        inner.style.height = "22px";
        inner.innerHTML = `
            <div style="width:20px;height:20px;border-radius:9999px;background:#0f172a;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.3);display:flex;align-items:center;justify-content:center">
                <div style="width:6px;height:6px;border-radius:9999px;background:#ffffff"></div>
            </div>
        `;
    } else if (kind === "destination") {
        inner.style.width = "32px";
        inner.style.height = "40px";
        inner.innerHTML = `
            <svg width="32" height="40" viewBox="0 0 32 40" fill="none" style="filter:drop-shadow(0 5px 10px rgba(15,23,42,0.28))">
                <path d="M16 1C7.716 1 1 7.716 1 16C1 26.8 16 39 16 39C16 39 31 26.8 31 16C31 7.716 24.284 1 16 1Z" fill="${hex}" stroke="#ffffff" stroke-width="2.5"/>
                <circle cx="16" cy="15.5" r="5.5" fill="#ffffff"/>
                <circle cx="16" cy="15.5" r="2.4" fill="${hex}"/>
            </svg>
        `;
    } else if (kind === "waypoint") {
        const text = escapeHtml(m.label ?? "•");
        inner.style.width = "28px";
        inner.style.height = "28px";
        inner.innerHTML = `
            <div style="width:26px;height:26px;border-radius:9999px;background:${hex};border:2.5px solid #ffffff;box-shadow:0 4px 10px rgba(15,23,42,0.24);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:11px;font-weight:800">
                ${text}
            </div>
        `;
    } else {
        // stop / incident
        const isInc = kind === "incident";
        const bg = isInc ? "#dc2626" : "#d97706";
        inner.style.width = "26px";
        inner.style.height = "26px";
        inner.innerHTML = `
            <div style="width:24px;height:24px;border-radius:${isInc ? "8px" : "9999px"};background:${bg};border:2.5px solid #ffffff;box-shadow:0 4px 10px rgba(15,23,42,0.26);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:12px;font-weight:800;${isInc ? "transform:rotate(45deg)" : ""}">
                <span style="${isInc ? "transform:rotate(-45deg);display:inline-block" : ""}">${isInc ? "!" : "●"}</span>
            </div>
        `;
    }

    const onClickRef: { current?: () => void } = { current: m.onClick };
    root.addEventListener("click", () => {
        onClickRef.current?.();
    });

    const marker = new MapLibreMarker({
        element: root,
        anchor: kind === "destination" ? "bottom" : "center",
    }).setLngLat([m.position.lng, m.position.lat]);

    const popupKey = `${m.title ?? ""}|${m.subtitle ?? ""}|${m.badge ?? ""}|${colorKey}`;
    if (m.title || m.subtitle) {
        const popup = new MapLibrePopup({
            offset: kind === "destination" ? 36 : 22,
            closeButton: true,
            className: "protrack-map-popup",
            maxWidth: "250px",
        }).setHTML(buildPopupHtml(m));
        marker.setPopup(popup);
    }

    marker.addTo(map);
    return {
        marker,
        root,
        rotator,
        pulse,
        labelEl,
        pos: { ...m.position },
        heading,
        kind,
        color: colorKey,
        popupKey,
        rafId: null,
        onClickRef,
    };
}

function shortestAngleDelta(fromDeg: number, toDeg: number): number {
    return ((((toDeg - fromDeg) % 360) + 540) % 360) - 180;
}

function animateMarkerTo(
    entry: MarkerEntry,
    targetPos: { lat: number; lng: number },
    targetHeading: number
) {
    if (entry.rafId !== null) {
        cancelAnimationFrame(entry.rafId);
        entry.rafId = null;
    }

    const distM = haversineMeters(entry.pos, targetPos);
    const headingDelta = shortestAngleDelta(entry.heading, targetHeading);

    // Snap immediately on first placement, tiny jitter, or huge jumps (> 5 km)
    if (distM > 5000 || (distM < 0.5 && Math.abs(headingDelta) < 1)) {
        entry.pos = { ...targetPos };
        entry.heading = targetHeading;
        entry.marker.setLngLat([targetPos.lng, targetPos.lat]);
        if (entry.rotator) {
            entry.rotator.style.transform = `rotate(${targetHeading}deg)`;
        }
        return;
    }

    const startPos = { ...entry.pos };
    const startHeading = entry.heading;
    const durationMs = 850;
    const startTime = performance.now();

    const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        const lat = startPos.lat + (targetPos.lat - startPos.lat) * eased;
        const lng = startPos.lng + (targetPos.lng - startPos.lng) * eased;
        const heading = (startHeading + headingDelta * eased + 360) % 360;

        entry.pos = { lat, lng };
        entry.heading = heading;
        entry.marker.setLngLat([lng, lat]);
        if (entry.rotator) {
            entry.rotator.style.transform = `rotate(${heading}deg)`;
        }

        if (t < 1) {
            entry.rafId = requestAnimationFrame(step);
        } else {
            entry.rafId = null;
        }
    };

    entry.rafId = requestAnimationFrame(step);
}

export function MapLibreMap({
    center = DEFAULT_CENTER,
    zoom = 13,
    height = "460px",
    markers = [],
    routePath = [],
    traveledPath = [],
    remainingPath = [],
    className = "",
    fitKey,
    defaultStyle = "liberty",
    showControls = true,
    showStyleSwitcher = true,
    showLegend = true,
    snappedSource,
}: HybridMapProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<MapLibreInstance | null>(null);
    const styleReadyRef = useRef(false);
    const fallbackAppliedRef = useRef(false);
    const markersMapRef = useRef<Map<string, MarkerEntry>>(new Map());
    const fittedStateRef = useRef<{ key: string; hadRoute: boolean }>({ key: "", hadRoute: false });
    const latestPathsRef = useRef({
        traveled: traveledPath,
        remaining: remainingPath,
        planned: routePath,
    });

    const [activeStyle, setActiveStyle] = useState<MapStyleKey>(defaultStyle);
    const [is3D, setIs3D] = useState(false);
    const [followVehicle, setFollowVehicle] = useState(false);
    const [webglError, setWebglError] = useState(false);
    const [usingRasterFallback, setUsingRasterFallback] = useState(false);

    // Determine effective dual-route vs single planned route cleanly
    const effectivePaths = useMemo(() => {
        const hasSplit = traveledPath.length >= 2 || remainingPath.length >= 2;
        if (hasSplit) {
            return {
                traveled: traveledPath,
                remaining: remainingPath,
                planned: [] as { lat: number; lng: number }[],
            };
        }
        return {
            traveled: [] as { lat: number; lng: number }[],
            remaining: [] as { lat: number; lng: number }[],
            planned: routePath,
        };
    }, [traveledPath, remainingPath, routePath]);

    latestPathsRef.current = effectivePaths;

    const primaryVehicle = useMemo(
        () =>
            markers.find((m) => (m.kind ?? "vehicle") === "vehicle" && m.primary) ??
            markers.find((m) => (m.kind ?? "vehicle") === "vehicle" && !m.excludeFromFit) ??
            markers.find((m) => (m.kind ?? "vehicle") === "vehicle") ??
            null,
        [markers]
    );

    const applyRouteSources = useCallback(() => {
        const map = mapRef.current;
        if (!map || !styleReadyRef.current) return;
        ensureRouteLayers(map);
        const { traveled, remaining, planned } = latestPathsRef.current;

        const tSrc = map.getSource(SRC_TRAVELED) as GeoJSONSource | undefined;
        const rSrc = map.getSource(SRC_REMAINING) as GeoJSONSource | undefined;
        const pSrc = map.getSource(SRC_PLANNED) as GeoJSONSource | undefined;

        tSrc?.setData(toLineFeature(traveled));
        rSrc?.setData(toLineFeature(remaining));
        pSrc?.setData(toLineFeature(planned));

        // When traveledPath has no remainingPath (e.g. completed order), switch traveled dash to solid blue feel
        if (map.getLayer("protrack-traveled-core")) {
            const isCompletedOnly = traveled.length >= 2 && remaining.length < 2;
            map.setPaintProperty(
                "protrack-traveled-core",
                "line-color",
                isCompletedOnly ? "#2563eb" : "#475569"
            );
            map.setPaintProperty(
                "protrack-traveled-core",
                "line-dasharray",
                isCompletedOnly ? [1, 0] : [2.2, 1.5]
            );
        }
    }, []);

    const fitAll = useCallback(
        (animate = true) => {
            const map = mapRef.current;
            if (!map) return;

            const allPts: { lat: number; lng: number }[] = [
                ...effectivePaths.traveled,
                ...effectivePaths.remaining,
                ...effectivePaths.planned,
                ...markers.filter((m) => !m.excludeFromFit).map((m) => m.position),
            ];
            const isCompact = (containerRef.current?.clientHeight ?? 460) < 320;
            const pad = isCompact
                ? { top: 44, right: 48, bottom: 44, left: 48 }
                : { top: 62, right: 62, bottom: 68, left: 62 };

            if (allPts.length >= 2) {
                let minLng = Infinity;
                let maxLng = -Infinity;
                let minLat = Infinity;
                let maxLat = -Infinity;
                for (const p of allPts) {
                    if (p.lng < minLng) minLng = p.lng;
                    if (p.lng > maxLng) maxLng = p.lng;
                    if (p.lat < minLat) minLat = p.lat;
                    if (p.lat > maxLat) maxLat = p.lat;
                }
                const bounds: LngLatBoundsLike = [
                    [minLng, minLat],
                    [maxLng, maxLat],
                ];
                map.resize();
                map.fitBounds(bounds, {
                    padding: pad,
                    maxZoom: 16,
                    duration: animate ? 700 : 0,
                });
            } else if (allPts.length === 1) {
                map.easeTo({
                    center: [allPts[0].lng, allPts[0].lat],
                    zoom: Math.max(zoom, 14),
                    duration: animate ? 650 : 0,
                });
            } else {
                map.easeTo({
                    center: [center.lng, center.lat],
                    zoom,
                    duration: animate ? 650 : 0,
                });
            }
        },
        [effectivePaths, markers, center.lat, center.lng, zoom]
    );

    // Store latest fitAll in a ref so map `load` event always calls the freshest closure
    const fitAllRef = useRef(fitAll);
    fitAllRef.current = fitAll;

    // Initialize MapLibre GL map once
    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        let map: MapLibreInstance;
        try {
            map = new MapLibreInstance({
                container: containerRef.current,
                style: VECTOR_STYLES[defaultStyle].url,
                center: [center.lng, center.lat],
                zoom,
                pitch: 0,
                bearing: 0,
                attributionControl: { compact: true },
            });
        } catch {
            setWebglError(true);
            return;
        }

        if (showControls) {
            map.addControl(
                new NavigationControl({
                    showZoom: true,
                    showCompass: true,
                    visualizePitch: true,
                }),
                "top-right"
            );
        }

        map.on("style.load", () => {
            styleReadyRef.current = true;
            applyRouteSources();
            // Ensure initial bounds fit reliably once style & dimensions are ready
            if (fittedStateRef.current.key === "" || !fittedStateRef.current.hadRoute) {
                requestAnimationFrame(() => fitAllRef.current(false));
            }
        });

        map.on("dragstart", () => {
            setFollowVehicle(false);
        });

        map.on("pitchend", () => {
            setIs3D(map.getPitch() > 15);
        });

        map.on("error", (ev) => {
            // Only swap to raster fallback if the initial vector style itself could not be fetched
            const msg = String((ev as { error?: { message?: string } }).error?.message ?? "");
            if (
                !styleReadyRef.current &&
                !fallbackAppliedRef.current &&
                (msg.includes("Failed to fetch") || msg.includes("404") || msg.includes("style") || msg.includes("openfreemap"))
            ) {
                fallbackAppliedRef.current = true;
                setUsingRasterFallback(true);
                map.setStyle(OSM_RASTER_FALLBACK_STYLE);
            }
        });

        mapRef.current = map;

        const ro = new ResizeObserver(() => {
            map.resize();
        });
        ro.observe(containerRef.current);

        return () => {
            ro.disconnect();
            for (const entry of markersMapRef.current.values()) {
                if (entry.rafId !== null) cancelAnimationFrame(entry.rafId);
                entry.marker.remove();
            }
            markersMapRef.current.clear();
            map.remove();
            mapRef.current = null;
            styleReadyRef.current = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Switch map vector style dynamically without losing markers or routes
    const handleStyleSwitch = useCallback((nextStyle: MapStyleKey) => {
        const map = mapRef.current;
        if (!map || nextStyle === activeStyle) return;
        setActiveStyle(nextStyle);
        setUsingRasterFallback(false);
        styleReadyRef.current = false;
        fallbackAppliedRef.current = false;
        for (const id of ROUTE_LAYER_IDS) {
            if (map.getLayer(id)) map.removeLayer(id);
        }
        map.setStyle(VECTOR_STYLES[nextStyle].url);
    }, [activeStyle]);

    // Sync route GeoJSON layers whenever paths change
    useEffect(() => {
        applyRouteSources();
    }, [effectivePaths, applyRouteSources]);

    // Sync custom DOM markers with smooth interpolation
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        const nextIds = new Set(markers.map((m) => String(m.id)));
        const existingMap = markersMapRef.current;

        for (const [id, entry] of existingMap.entries()) {
            if (!nextIds.has(id)) {
                if (entry.rafId !== null) cancelAnimationFrame(entry.rafId);
                entry.marker.remove();
                existingMap.delete(id);
            }
        }

        for (const m of markers) {
            const id = String(m.id);
            const entry = existingMap.get(id);

            if (!entry) {
                existingMap.set(id, createMarkerEntry(m, map));
                continue;
            }

            // Re-create if marker visual kind changes
            const nextKind = m.kind ?? "vehicle";
            const nextColor = m.color ?? (nextKind === "destination" ? "green" : nextKind === "origin" ? "slate" : "blue");
            if (entry.kind !== nextKind || (nextKind !== "vehicle" && entry.color !== nextColor)) {
                if (entry.rafId !== null) cancelAnimationFrame(entry.rafId);
                entry.marker.remove();
                existingMap.set(id, createMarkerEntry(m, map));
                continue;
            }

            entry.onClickRef.current = m.onClick;

            // Update vehicle color/pulse/label without recreating marker
            if (entry.kind === "vehicle") {
                const hex = MARKER_HEX[nextColor] ?? "#2563eb";
                if (entry.color !== nextColor && entry.rotator) {
                    entry.color = nextColor;
                    entry.rotator.innerHTML = `
                        <div style="width:26px;height:26px;border-radius:9999px;background:${hex};display:flex;align-items:center;justify-content:center">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                                <path d="M12 2.5L20 20.5L12 16.5L4 20.5L12 2.5Z" fill="#ffffff" stroke="#ffffff" stroke-width="1" stroke-linejoin="round"/>
                            </svg>
                        </div>
                    `;
                }
                if (entry.pulse) {
                    entry.pulse.style.backgroundColor = hex;
                    entry.pulse.style.display = m.pulse ? "block" : "none";
                }
                if (entry.labelEl && m.label) {
                    entry.labelEl.textContent = m.label;
                }
            }

            // Compute heading automatically from previous pos when moving without explicit heading
            let targetHeading = m.heading;
            if (targetHeading === undefined || targetHeading === null) {
                const moved = haversineMeters(entry.pos, m.position);
                targetHeading = moved >= 4 ? computeBearing(entry.pos, m.position) : entry.heading;
            }

            animateMarkerTo(entry, m.position, targetHeading);

            // Update popup content only when changed
            const popupKey = `${m.title ?? ""}|${m.subtitle ?? ""}|${m.badge ?? ""}|${nextColor}`;
            if (popupKey !== entry.popupKey) {
                entry.popupKey = popupKey;
                const popup = entry.marker.getPopup();
                if (popup) {
                    popup.setHTML(buildPopupHtml(m));
                } else if (m.title || m.subtitle) {
                    entry.marker.setPopup(
                        new MapLibrePopup({
                            offset: nextKind === "destination" ? 36 : 22,
                            closeButton: true,
                            className: "protrack-map-popup",
                            maxWidth: "250px",
                        }).setHTML(buildPopupHtml(m))
                    );
                }
            }
        }
    }, [markers]);

    // Smart camera: fit bounds once per fitKey (and once more when async route geometry arrives)
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        const key = String(fitKey ?? "default");
        const hasRoute =
            effectivePaths.traveled.length >= 2 ||
            effectivePaths.remaining.length >= 2 ||
            effectivePaths.planned.length >= 2;
        const hasData = hasRoute || markers.length > 0;
        const prev = fittedStateRef.current;

        if (!hasData) return;

        const keyChanged = prev.key !== key;
        const routeJustArrived = prev.key === key && !prev.hadRoute && hasRoute;

        if (keyChanged || routeJustArrived) {
            fittedStateRef.current = { key, hadRoute: hasRoute };
            requestAnimationFrame(() => fitAll(prev.key !== ""));
        }
    }, [fitKey, effectivePaths, markers.length, fitAll]);

    // Follow active vehicle smoothly when toggled on
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !followVehicle || !primaryVehicle) return;
        map.easeTo({
            center: [primaryVehicle.position.lng, primaryVehicle.position.lat],
            duration: 750,
        });
    }, [followVehicle, primaryVehicle?.position.lat, primaryVehicle?.position.lng]);

    const toggle3D = useCallback(() => {
        const map = mapRef.current;
        if (!map) return;
        const next = !is3D;
        setIs3D(next);
        map.easeTo({
            pitch: next ? 52 : 0,
            bearing: next ? -12 : 0,
            duration: 650,
        });
    }, [is3D]);

    const hasDualRoute = effectivePaths.traveled.length >= 2 || effectivePaths.remaining.length >= 2;
    const hasPlannedRoute = effectivePaths.planned.length >= 2;
    const showSnappedBadge =
        snappedSource === "osrm_match" || snappedSource === "osrm_route" || snappedSource === "hybrid";

    if (webglError) {
        return (
            <div
                style={{ height }}
                className={`flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-6 text-center ${className}`}
            >
                <p className="text-sm font-semibold text-slate-700">
                    Tu navegador no pudo inicializar el mapa vectorial WebGL
                </p>
                <p className="mt-1 text-xs text-slate-500">
                    Centro: {center.lat.toFixed(4)}, {center.lng.toFixed(4)} · {markers.length} marcadores
                </p>
            </div>
        );
    }

    return (
        <div
            style={{ height }}
            className={`relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 ${className}`}
        >
            <div ref={containerRef} className="h-full w-full" />

            {/* Top-left style switcher */}
            {showStyleSwitcher && (
                <div className="pointer-events-auto absolute left-3 top-3 z-10 flex items-center gap-0.5 rounded-xl border border-slate-200/90 bg-white/90 p-0.5 shadow-sm backdrop-blur-md">
                    {(Object.keys(VECTOR_STYLES) as MapStyleKey[]).map((key) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => handleStyleSwitch(key)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                                activeStyle === key && !usingRasterFallback
                                    ? "bg-slate-900 text-white shadow-xs"
                                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                            }`}
                        >
                            {VECTOR_STYLES[key].label}
                        </button>
                    ))}
                </div>
            )}

            {/* Bottom-right floating action controls */}
            {showControls && (
                <div className="pointer-events-auto absolute bottom-8 right-3 z-10 flex flex-col gap-1.5">
                    <button
                        type="button"
                        onClick={toggle3D}
                        title={is3D ? "Cambiar a vista 2D" : "Cambiar a vista 3D"}
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border text-[11px] font-bold shadow-sm backdrop-blur-md transition cursor-pointer ${
                            is3D
                                ? "border-blue-600 bg-blue-600 text-white"
                                : "border-slate-200/90 bg-white/92 text-slate-700 hover:bg-white"
                        }`}
                    >
                        {is3D ? "2D" : "3D"}
                    </button>

                    <button
                        type="button"
                        onClick={() => fitAll(true)}
                        title="Ajustar vista a la ruta"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 bg-white/92 text-slate-700 shadow-sm backdrop-blur-md transition hover:bg-white cursor-pointer"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                        </svg>
                    </button>

                    {primaryVehicle && (
                        <button
                            type="button"
                            onClick={() => {
                                const next = !followVehicle;
                                setFollowVehicle(next);
                                if (next && mapRef.current) {
                                    mapRef.current.easeTo({
                                        center: [primaryVehicle.position.lng, primaryVehicle.position.lat],
                                        zoom: Math.max(mapRef.current.getZoom(), 15),
                                        duration: 650,
                                    });
                                }
                            }}
                            title={followVehicle ? "Dejar de seguir vehículo" : "Seguir vehículo en vivo"}
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-sm backdrop-blur-md transition cursor-pointer ${
                                followVehicle
                                    ? "border-blue-600 bg-blue-600 text-white"
                                    : "border-slate-200/90 bg-white/92 text-slate-700 hover:bg-white"
                            }`}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <polygon points="3 11 22 2 13 21 11 13 3 11" />
                            </svg>
                        </button>
                    )}
                </div>
            )}

            {/* Bottom-left route legend */}
            {showLegend && (hasDualRoute || hasPlannedRoute || showSnappedBadge) && (
                <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white/90 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur-md">
                    {effectivePaths.traveled.length >= 2 && (
                        <span className="inline-flex items-center gap-1.5">
                            <span
                                className={`inline-block w-4 ${
                                    effectivePaths.remaining.length >= 2
                                        ? "border-t-2 border-dashed border-slate-500"
                                        : "h-1 rounded-full bg-blue-600"
                                }`}
                            />
                            {effectivePaths.remaining.length >= 2 ? "Recorrido" : "Ruta completada"}
                        </span>
                    )}
                    {(effectivePaths.remaining.length >= 2 || hasPlannedRoute) && (
                        <span className="inline-flex items-center gap-1.5">
                            <span className="inline-block h-1.5 w-4 rounded-full bg-blue-600 ring-1 ring-blue-900/40" />
                            {effectivePaths.remaining.length >= 2 ? "Ruta restante" : "Ruta vial"}
                        </span>
                    )}
                    {showSnappedBadge && (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/70">
                            {snappedSource === "osrm_match"
                                ? "Snap vial GPS"
                                : "Ruta por calles"}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}
