"use client";

import { useMemo } from 'react';
import { useAdminTracking } from '../hooks/useAdminTracking';
import { HybridMap, type MapMarkerItem } from '@/modules/shared/components/HybridMap';
import { useRouteGeometry } from '@/modules/shared/hooks/useRouteGeometry';
import { FiRefreshCw, FiNavigation, FiTruck, FiClock, FiMapPin } from 'react-icons/fi';

export function RealTimeTracking() {
    const {
        activeDrivers,
        waitingForGPS,
        selectedOrderId,
        setSelectedOrderId,
        routeHistory,
        selectedETA,
        resolvedAddress,
        isConnected,
        isLoading,
        error,
        refetch,
        reconnect,
    } = useAdminTracking();

    const selectedDriver = useMemo(
        () => activeDrivers.find((d) => d.orderId === selectedOrderId) || null,
        [activeDrivers, selectedOrderId]
    );

    const routeGeom = useRouteGeometry({
        mode: 'admin',
        orderId: selectedOrderId,
        livePoint: selectedDriver?.location ?? null,
        enabled: Boolean(selectedOrderId),
        pollIntervalMs: 30000,
    });

    const markers: MapMarkerItem[] = useMemo(() => {
        const list: MapMarkerItem[] = [];

        if (selectedOrderId && routeGeom.origin) {
            list.push({
                id: `origin-${selectedOrderId}`,
                position: routeGeom.origin,
                kind: 'origin',
                color: 'slate',
                title: `Origen — Orden #${selectedOrderId}`,
                subtitle: 'Punto de despacho inicial',
            });
        }

        if (selectedOrderId && routeGeom.destination) {
            list.push({
                id: `dest-${selectedOrderId}`,
                position: routeGeom.destination,
                kind: 'destination',
                color: 'green',
                title: `Destino — Orden #${selectedOrderId}`,
                subtitle: routeGeom.geometry?.remaining_km
                    ? `A ${routeGeom.geometry.remaining_km} km · ~${routeGeom.geometry.eta_minutes} min`
                    : 'Próxima entrega',
            });
        }

        if (selectedOrderId && routeGeom.stops.length > 0) {
            for (const s of routeGeom.stops) {
                const isIncident = s.type_stop.toLowerCase().includes('incidente');
                list.push({
                    id: `stop-${s.id}`,
                    position: { lat: s.lat, lng: s.lng },
                    kind: isIncident ? 'incident' : 'stop',
                    color: isIncident ? 'red' : 'amber',
                    title: s.type_stop,
                    subtitle: s.description || new Date(s.timestamp).toLocaleTimeString('es-CO'),
                    badge: new Date(s.timestamp).toLocaleTimeString('es-CO'),
                });
            }
        }

        for (const d of activeDrivers) {
            const isSelected = d.orderId === selectedOrderId;
            const position =
                isSelected && routeGeom.snappedPosition
                    ? routeGeom.snappedPosition
                    : d.location;
            const isFresh = Date.now() - Date.parse(d.timestamp) <= 90000;
            list.push({
                id: `drv-${d.orderId}`,
                position,
                kind: 'vehicle',
                heading: isSelected && routeGeom.bearing ? routeGeom.bearing : undefined,
                pulse: isFresh || isSelected,
                primary: isSelected,
                excludeFromFit: Boolean(selectedOrderId && !isSelected),
                label: d.vehiclePlate || `#${d.orderId}`,
                title: `Orden #${d.orderId} — ${d.driverName}`,
                subtitle: `${d.status}${d.vehiclePlate ? ` · ${d.vehiclePlate}` : ''}`,
                badge: d.speedKmh ? `${d.speedKmh.toFixed(0)} km/h` : isFresh ? 'En vivo' : 'Última posición',
                color: isSelected ? 'green' : d.status === 'incidente' ? 'red' : 'blue',
                onClick: () => setSelectedOrderId(d.orderId),
            });
        }

        return list;
    }, [activeDrivers, selectedOrderId, routeGeom.origin, routeGeom.destination, routeGeom.stops, routeGeom.snappedPosition, routeGeom.bearing, routeGeom.geometry?.remaining_km, routeGeom.geometry?.eta_minutes, setSelectedOrderId]);

    const rawRoutePath = useMemo(
        () =>
            [...routeHistory]
                .reverse()
                .map((p) => ({ lat: p.latitude, lng: p.longitude })),
        [routeHistory]
    );

    const displayDistanceCovered = routeGeom.geometry?.distance_covered_km ?? selectedETA?.distance_covered_km ?? 0;
    const displayRemainingKm = routeGeom.geometry?.remaining_km ?? selectedETA?.remaining_km ?? 0;
    const displayAvgSpeed = routeGeom.geometry?.avg_speed_kmh ?? selectedETA?.avg_speed_kmh ?? 0;
    const displayETA = routeGeom.geometry?.eta_minutes ?? selectedETA?.eta_minutes ?? 0;
    const showTelemetry = Boolean(selectedETA || routeGeom.geometry);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Rastreo GPS en Tiempo Real</h1>
                    <p className="text-sm text-slate-600">
                        Monitoreo en vivo de flota, trayectorias (polylines), timeline histórico y ETA dinámico
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${
                            isConnected ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                        }`}
                    >
                        <span className={`h-2 w-2 rounded-full ${isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                        {isConnected ? 'WebSocket Autenticado' : 'Desconectado'}
                    </span>
                    {!isConnected && (
                        <button
                            onClick={reconnect}
                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                            Reconectar
                        </button>
                    )}
                    <button
                        onClick={refetch}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        <FiRefreshCw size={14} /> Actualizar
                    </button>
                </div>
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Active drivers sidebar */}
                <div className="space-y-3 lg:col-span-4">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
                        Conductores Activos ({activeDrivers.length})
                    </h2>
                    {waitingForGPS.map(id => (
                        <div key={id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
                            Orden #{id} · Dispositivo conectado, esperando la primera ubicación
                        </div>
                    ))}
                    {isLoading ? (
                        <div className="h-32 animate-pulse rounded-xl bg-slate-200" />
                    ) : activeDrivers.length === 0 && waitingForGPS.length === 0 ? (
                        <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                            No hay conductores transmitiendo ubicación en este momento.
                        </div>
                    ) : (
                        activeDrivers.map((d) => (
                            <button
                                key={d.orderId}
                                onClick={() => setSelectedOrderId(d.orderId === selectedOrderId ? null : d.orderId)}
                                className={`w-full rounded-xl border p-4 text-left transition cursor-pointer ${
                                    d.orderId === selectedOrderId
                                        ? 'border-blue-500 bg-blue-50/70 shadow-sm'
                                        : 'border-slate-200 bg-white hover:border-slate-300'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="font-semibold text-slate-900">Orden #{d.orderId}</span>
                                    <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800">
                                        {d.status}
                                    </span>
                                </div>
                                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-700">
                                    <FiTruck size={14} /> {d.driverName} {d.vehiclePlate ? `· ${d.vehiclePlate}` : ''}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                    GPS: {d.location.lat.toFixed(5)}, {d.location.lng.toFixed(5)}
                                    {d.speedKmh ? ` · ${d.speedKmh.toFixed(0)} km/h` : ''}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-400">
                                     {Date.now() - Date.parse(d.timestamp) > 90000 ? (d.deviceOnline ? 'Conectado sin GPS · ' : 'Sin señal · ') : 'GPS activo · '}{new Date(d.timestamp).toLocaleTimeString('es-CO')}
                                </p>
                            </button>
                        ))
                    )}
                </div>

                {/* Live Map + Selected Route Telemetry & Timeline */}
                <div className="space-y-4 lg:col-span-8">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4">
                        <HybridMap
                            height="480px"
                            markers={markers}
                            traveledPath={selectedOrderId ? routeGeom.traveledPath : []}
                            remainingPath={selectedOrderId ? routeGeom.remainingPath : []}
                            routePath={
                                selectedOrderId && routeGeom.traveledPath.length < 2 && routeGeom.remainingPath.length < 2
                                    ? rawRoutePath
                                    : undefined
                            }
                            snappedSource={selectedOrderId ? routeGeom.geometry?.source : undefined}
                            fitKey={selectedOrderId ? `order-${selectedOrderId}` : 'fleet'}
                            center={selectedDriver?.location}
                        />
                    </div>

                    {selectedDriver && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                <div>
                                    <h3 className="font-semibold text-slate-900">
                                        Detalle de Ruta — Orden #{selectedDriver.orderId} ({selectedDriver.driverName})
                                    </h3>
                                    {resolvedAddress && (
                                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                                            <FiMapPin size={13} className="text-blue-600 shrink-0" />
                                            <span>{resolvedAddress}</span>
                                        </p>
                                    )}
                                </div>
                                <span className="text-xs font-medium text-slate-500">
                                    {routeHistory.length} punto(s) GPS registrados
                                </span>
                            </div>

                            {showTelemetry && (
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    <div className="rounded-xl bg-slate-50 p-3">
                                        <p className="text-[11px] text-slate-500 flex items-center gap-1"><FiNavigation size={11} /> Recorrido</p>
                                        <p className="mt-1 text-sm font-bold text-slate-900">{displayDistanceCovered} km</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 p-3">
                                        <p className="text-[11px] text-slate-500">Restante</p>
                                        <p className="mt-1 text-sm font-bold text-slate-900">{displayRemainingKm} km</p>
                                    </div>
                                    <div className="rounded-xl bg-slate-50 p-3">
                                        <p className="text-[11px] text-slate-500">Velocidad prom.</p>
                                        <p className="mt-1 text-sm font-bold text-slate-900">{displayAvgSpeed} km/h</p>
                                    </div>
                                    <div className="rounded-xl bg-blue-50 p-3">
                                        <p className="text-[11px] text-blue-700 flex items-center gap-1"><FiClock size={11} /> ETA Dinámico</p>
                                        <p className="mt-1 text-sm font-bold text-blue-900">{displayETA} min</p>
                                    </div>
                                </div>
                            )}

                            {/* Route Timeline */}
                            {routeHistory.length > 0 && (
                                <div>
                                    <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                                        Timeline de Ubicaciones Recientes
                                    </h4>
                                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                                        {routeHistory.slice(0, 15).map((pt, idx) => (
                                            <div key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs">
                                                <span className="font-mono text-slate-700">
                                                    {pt.latitude.toFixed(5)}, {pt.longitude.toFixed(5)}
                                                </span>
                                                <span className="text-slate-500">
                                                    {new Date(pt.timestamp).toLocaleTimeString('es-CO')}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
