"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, API_BASE_URL } from "@/lib/apiClient";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { PageHeader } from "@/modules/dashboard/components/PageHeader";
import { HybridMap, type MapMarkerItem } from "@/modules/shared/components/HybridMap";
import { toast } from "sonner";

interface KPIData {
    tat_avg_hours: number;
    otd_percentage: number;
    incidence_rate_per_100: number;
    pod_compliance_percentage: number;
    fleet_utilization: {
        total_drivers: number;
        active_drivers: number;
        busy_drivers: number;
        driver_utilization: number;
        total_vehicles: number;
        busy_vehicles: number;
        vehicle_utilization: number;
    };
    revenue: {
        total_cop: number;
        collected_cop: number;
        pending_cop: number;
        collection_rate_pct: number;
        paid_packages: number;
        total_packages: number;
    };
    counts: {
        total_packages: number;
        delivered_packages: number;
        total_incidents: number;
        open_incidents: number;
    };
    orders_by_status: Record<string, number>;
    packages_by_status: Record<string, number>;
    incidents_by_category: Record<string, number>;
    daily_trend: { date: string; delivered: number; created: number }[];
}

interface ActiveOrderMapItem {
    order_id: number;
    status: string;
    driver_name: string;
    vehicle_plate: string;
    last_location?: { latitude: number; longitude: number; timestamp: string };
}

export default function PanelPage() {
    const token = useAuthStore((s) => s.token);

    const { data: kpis, isLoading } = useQuery<KPIData>({
        queryKey: ["analytics", "kpis"],
        queryFn: async () => {
            const res = await api.get("/analytics/kpis");
            return res.data.data;
        },
        refetchInterval: 30000,
    });

    const { data: activeOrders = [] } = useQuery<ActiveOrderMapItem[]>({
        queryKey: ["admin", "active-orders-summary"],
        queryFn: async () => {
            const res = await api.get("/admin/tracking/active-orders");
            return res.data.data || [];
        },
        refetchInterval: 20000,
    });

    const markers: MapMarkerItem[] = useMemo(
        () =>
            activeOrders
                .filter((o) => o.last_location)
                .map((o) => ({
                    id: `order-${o.order_id}`,
                    position: {
                        lat: o.last_location!.latitude,
                        lng: o.last_location!.longitude,
                    },
                    kind: "vehicle",
                    pulse: true,
                    label: o.vehicle_plate || `#${o.order_id}`,
                    title: `Orden #${o.order_id} — ${o.driver_name || "Conductor"}`,
                    subtitle: `Placa ${o.vehicle_plate || "N/A"}`,
                    badge: o.status,
                    color: o.status === "incidente" ? "red" : "blue",
                })),
        [activeOrders]
    );

    const handleDownloadReport = async (type: "orders" | "incidents" | "packages", format: "csv" | "pdf") => {
        try {
            const res = await fetch(`${API_BASE_URL}/reports/export?type=${type}&format=${format}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (!res.ok) throw new Error("Error exportando");
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `protrack_${type}.${format}`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success(`Reporte ${type.toUpperCase()} (${format.toUpperCase()}) descargado`);
        } catch {
            toast.error("No se pudo exportar el reporte");
        }
    };

    const maxDaily = useMemo(() => {
        if (!kpis?.daily_trend?.length) return 1;
        return Math.max(1, ...kpis.daily_trend.map((d) => Math.max(d.created, d.delivered)));
    }, [kpis]);

    return (
        <div className="space-y-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <PageHeader
                    eyebrow="Centro de Control ProTrack"
                    title="Panel Ejecutivo y KPIs Operativos"
                    description="Métricas en vivo del modelo de negocio: SLA (OTD), TAT, cumplimiento POD, utilización de flota y recaudo B2B."
                />
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => handleDownloadReport("orders", "pdf")}
                        className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                        Exportar Órdenes PDF
                    </button>
                    <button
                        onClick={() => handleDownloadReport("packages", "csv")}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        Exportar Recaudo Excel/CSV
                    </button>
                    <button
                        onClick={() => handleDownloadReport("incidents", "pdf")}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                    >
                        Incidencias PDF
                    </button>
                </div>
            </div>

            {isLoading || !kpis ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[1, 2, 3, 4].map((n) => (
                        <div key={n} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
                    ))}
                </div>
            ) : (
                <>
                    {/* 6 Core Business Model KPI Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Puntualidad (OTD / SLA)</p>
                            <p className="mt-2 text-3xl font-bold text-emerald-600">{kpis.otd_percentage}%</p>
                            <p className="mt-1 text-xs text-slate-500">
                                {kpis.counts.delivered_packages} de {kpis.counts.total_packages} paquetes entregados
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tiempo Promedio de Entrega (TAT)</p>
                            <p className="mt-2 text-3xl font-bold text-blue-600">{kpis.tat_avg_hours} h</p>
                            <p className="mt-1 text-xs text-slate-500">Promedio desde creación hasta confirmación POD</p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Entregas con Evidencia Válida (POD)</p>
                            <p className="mt-2 text-3xl font-bold text-indigo-600">{kpis.pod_compliance_percentage}%</p>
                            <p className="mt-1 text-xs text-slate-500">Meta ANS: 100% con foto + sello SHA-256 Ley 527</p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tasa de Incidencias / 100 Entregas</p>
                            <p className="mt-2 text-3xl font-bold text-amber-600">{kpis.incidence_rate_per_100}</p>
                            <p className="mt-1 text-xs text-slate-500">
                                {kpis.counts.open_incidents} abiertas de {kpis.counts.total_incidents} totales
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Utilización de Flota</p>
                            <p className="mt-2 text-3xl font-bold text-slate-900">
                                {kpis.fleet_utilization.driver_utilization}%
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                                Conductores en ruta: {kpis.fleet_utilization.busy_drivers}/{kpis.fleet_utilization.active_drivers} · Vehículos: {kpis.fleet_utilization.busy_vehicles}/{kpis.fleet_utilization.total_vehicles}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ingresos y Recaudo por Flete</p>
                            <p className="mt-2 text-2xl font-bold text-slate-900">
                                COP ${kpis.revenue.total_cop.toLocaleString("es-CO")}
                            </p>
                            <p className="mt-1 text-xs text-emerald-700">
                                Recaudado: ${kpis.revenue.collected_cop.toLocaleString("es-CO")} ({kpis.revenue.collection_rate_pct}%) · Pendiente: ${kpis.revenue.pending_cop.toLocaleString("es-CO")}
                            </p>
                        </div>
                    </div>

                    {/* Trend Chart + Live Fleet Map */}
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
                            <h3 className="text-base font-semibold text-slate-900">Actividad últimos 14 días</h3>
                            <p className="text-xs text-slate-500 mb-4">Paquetes registrados (gris) vs. entregados (azul)</p>
                            <div className="flex h-48 items-end gap-1.5 pt-4">
                                {kpis.daily_trend.map((d) => (
                                    <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                                        <div className="flex w-full items-end justify-center gap-0.5 h-36">
                                            <div
                                                title={`${d.date}: ${d.created} creados`}
                                                style={{ height: `${Math.max(4, (d.created / maxDaily) * 100)}%` }}
                                                className="w-2 rounded-t bg-slate-300"
                                            />
                                            <div
                                                title={`${d.date}: ${d.delivered} entregados`}
                                                style={{ height: `${Math.max(4, (d.delivered / maxDaily) * 100)}%` }}
                                                className="w-2 rounded-t bg-blue-600"
                                            />
                                        </div>
                                        <span className="text-[10px] text-slate-400">{d.date.slice(8)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
                            <div className="flex items-center justify-between mb-3">
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900">Mapa Operativo de Flota en Vivo</h3>
                                    <p className="text-xs text-slate-500">
                                        {activeOrders.length} orden(es) activas monitoreadas en tiempo real (MapLibre vectorial)
                                    </p>
                                </div>
                            </div>
                            <HybridMap height="280px" markers={markers} fitKey="panel-fleet" showStyleSwitcher={false} />
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
