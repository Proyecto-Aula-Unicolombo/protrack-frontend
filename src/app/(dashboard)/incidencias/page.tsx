"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, API_BASE_URL, resolveMediaUrl } from "@/lib/apiClient";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { PageHeader } from "@/modules/dashboard/components/PageHeader";
import { toast } from "sonner";

interface IncidentRow {
    id: number;
    order_id: number;
    package_id?: number;
    num_package?: string;
    driver_name: string;
    category: string;
    severity: string;
    status: string;
    status_code: string;
    description: string;
    evidence_url?: string;
    resolution_notes?: string;
    created_at: string;
}

interface IncidentsResponse {
    data: IncidentRow[];
    summary: {
        total: number;
        abierto: number;
        en_progreso: number;
        cerrado: number;
    };
}

export default function IncidenciasPage() {
    const token = useAuthStore((s) => s.token);
    const qc = useQueryClient();
    const [statusFilter, setStatusFilter] = useState("all");
    const [search, setSearch] = useState("");
    const [activeIncident, setActiveIncident] = useState<IncidentRow | null>(null);
    const [nextStatus, setNextStatus] = useState("en_progreso");
    const [notes, setNotes] = useState("");

    const { data, isLoading } = useQuery<IncidentsResponse>({
        queryKey: ["incidents", statusFilter, search],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (statusFilter !== "all") params.set("status", statusFilter);
            if (search.trim()) params.set("search", search.trim());
            const res = await api.get(`/incidents/?${params.toString()}`);
            return res.data;
        },
    });

    const resolveMutation = useMutation({
        mutationFn: async (payload: { id: number; status: string; resolution_notes: string }) => {
            await api.patch(`/incidents/${payload.id}`, {
                status: payload.status,
                resolution_notes: payload.resolution_notes,
            });
        },
        onSuccess: () => {
            toast.success("Estado de incidencia actualizado");
            qc.invalidateQueries({ queryKey: ["incidents"] });
            setActiveIncident(null);
            setNotes("");
        },
        onError: () => toast.error("No se pudo actualizar la incidencia"),
    });

    const handleExport = async (format: "pdf" | "csv") => {
        try {
            const res = await fetch(`${API_BASE_URL}/reports/export?type=incidents&format=${format}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `protrack_incidencias.${format}`;
            a.click();
            URL.revokeObjectURL(url);
        } catch {
            toast.error("Error exportando incidencias");
        }
    };

    const summary = data?.summary ?? { total: 0, abierto: 0, en_progreso: 0, cerrado: 0 };
    const incidents = data?.data ?? [];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <PageHeader
                    eyebrow="Gestión de Incidencias"
                    title="Centro de Resolución de Novedades"
                    description="Flujo nativo persistente: Abierto → En Progreso → Cerrado, con evidencia fotográfica verificable y exportación."
                />
                <div className="flex gap-2">
                    <button
                        onClick={() => handleExport("pdf")}
                        className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                        Exportar PDF
                    </button>
                    <button
                        onClick={() => handleExport("csv")}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        Exportar CSV
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500">Total Incidencias</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">{summary.total}</p>
                </div>
                <div className="rounded-2xl border border-red-200 bg-red-50/50 p-4">
                    <p className="text-xs text-red-700">Abiertas</p>
                    <p className="mt-1 text-2xl font-bold text-red-700">{summary.abierto}</p>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4">
                    <p className="text-xs text-amber-700">En Progreso</p>
                    <p className="mt-1 text-2xl font-bold text-amber-700">{summary.en_progreso}</p>
                </div>
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                    <p className="text-xs text-emerald-700">Cerradas</p>
                    <p className="mt-1 text-2xl font-bold text-emerald-700">{summary.cerrado}</p>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por descripción, guía o conductor..."
                    className="w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                    <option value="all">Todos los estados</option>
                    <option value="abierto">Abierto</option>
                    <option value="en_progreso">En Progreso</option>
                    <option value="cerrado">Cerrado</option>
                </select>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">ID / Orden</th>
                            <th className="px-4 py-3">Conductor</th>
                            <th className="px-4 py-3">Categoría</th>
                            <th className="px-4 py-3">Descripción</th>
                            <th className="px-4 py-3">Estado</th>
                            <th className="px-4 py-3">Evidencia</th>
                            <th className="px-4 py-3 text-right">Gestión</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {isLoading ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">Cargando incidencias...</td>
                            </tr>
                        ) : incidents.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">Sin incidencias registradas</td>
                            </tr>
                        ) : (
                            incidents.map((inc) => (
                                <tr key={inc.id} className="hover:bg-slate-50">
                                    <td className="px-4 py-3 font-medium text-slate-900">
                                        #{inc.id} · Orden #{inc.order_id}
                                        {inc.num_package && <div className="text-xs text-slate-500">{inc.num_package}</div>}
                                    </td>
                                    <td className="px-4 py-3 text-slate-700">{inc.driver_name}</td>
                                    <td className="px-4 py-3">
                                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                                            {inc.category}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 max-w-xs text-slate-700">
                                        <p className="line-clamp-2">{inc.description}</p>
                                        {inc.resolution_notes && (
                                            <p className="mt-1 text-xs text-emerald-700">Resolución: {inc.resolution_notes}</p>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span
                                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                inc.status_code === "cerrado"
                                                    ? "bg-emerald-100 text-emerald-800"
                                                    : inc.status_code === "en_progreso"
                                                    ? "bg-amber-100 text-amber-800"
                                                    : "bg-red-100 text-red-800"
                                            }`}
                                        >
                                            {inc.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        {inc.evidence_url ? (
                                            <a
                                                href={resolveMediaUrl(inc.evidence_url) || "#"}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-xs font-medium text-blue-600 hover:underline"
                                            >
                                                Ver foto
                                            </a>
                                        ) : (
                                            <span className="text-xs text-slate-400">Sin foto</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <button
                                            onClick={() => {
                                                setActiveIncident(inc);
                                                setNextStatus(inc.status_code === "abierto" ? "en_progreso" : "cerrado");
                                                setNotes(inc.resolution_notes || "");
                                            }}
                                            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                                        >
                                            Gestionar
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Resolution Modal */}
            {activeIncident && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
                        <h3 className="text-lg font-bold text-slate-900">
                            Gestionar Incidencia #{activeIncident.id} (Orden #{activeIncident.order_id})
                        </h3>
                        <p className="text-sm text-slate-600">{activeIncident.description}</p>
                        {activeIncident.evidence_url && (
                            <img
                                src={resolveMediaUrl(activeIncident.evidence_url) || ""}
                                alt="Evidencia incidente"
                                className="max-h-48 w-full rounded-xl object-contain bg-slate-100 border"
                            />
                        )}
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Nuevo Estado</label>
                            <select
                                value={nextStatus}
                                onChange={(e) => setNextStatus(e.target.value)}
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            >
                                <option value="abierto">Abierto</option>
                                <option value="en_progreso">En Progreso</option>
                                <option value="cerrado">Cerrado</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">Notas de Resolución</label>
                            <textarea
                                rows={3}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Describe las acciones tomadas para resolver el incidente..."
                                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                            />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                onClick={() => setActiveIncident(null)}
                                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                            >
                                Cancelar
                            </button>
                            <button
                                disabled={resolveMutation.isPending}
                                onClick={() =>
                                    resolveMutation.mutate({
                                        id: activeIncident.id,
                                        status: nextStatus,
                                        resolution_notes: notes,
                                    })
                                }
                                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                            >
                                {resolveMutation.isPending ? "Guardando..." : "Guardar Resolución"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
