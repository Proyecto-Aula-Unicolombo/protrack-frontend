"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/apiClient";
import { ProtectedRoute } from "@/modules/auth/components/ProtectRoute";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { PageHeader } from "@/modules/dashboard/components/PageHeader";

interface TenantRow {
    id: number;
    name: string;
    slug: string;
    plan: string;
    monthly_package_limit: number;
    max_drivers: number;
    api_rate_limit: number;
    storage_limit_mb: number;
    is_active: boolean;
    custom_domain: string;
    coordinator_email: string;
    currency: string;
    tax_rate: number;
    package_prefix: string;
    suspended_reason: string;
    used_packages: number;
    month_packages: number;
    active_drivers: number;
    total_users: number;
    used_storage_mb: number;
}

function SuperAdminConsole() {
    const qc = useQueryClient();
    const { setActiveTenantId } = useAuthStore();

    const [form, setForm] = useState({
        name: "",
        slug: "",
        plan: "growth",
        coordinator_email: "",
        currency: "COP",
        admin_email: "",
        admin_password: "",
    });
    const [editing, setEditing] = useState<TenantRow | null>(null);

    const { data: stats } = useQuery({
        queryKey: ["platform-stats"],
        queryFn: async () => (await api.get("/tenants/stats")).data?.data,
    });

    const { data: tenants = [], isLoading } = useQuery<TenantRow[]>({
        queryKey: ["tenants-admin"],
        queryFn: async () => (await api.get("/tenants")).data?.data || [],
    });

    const createTenant = useMutation({
        mutationFn: async () => (await api.post("/tenants", form)).data,
        onSuccess: () => {
            toast.success("Empresa SaaS aprovisionada correctamente");
            qc.invalidateQueries({ queryKey: ["tenants-admin"] });
            qc.invalidateQueries({ queryKey: ["superadmin-tenants-switcher"] });
            qc.invalidateQueries({ queryKey: ["platform-stats"] });
            setForm({ name: "", slug: "", plan: "growth", coordinator_email: "", currency: "COP", admin_email: "", admin_password: "" });
        },
        onError: () => toast.error("No se pudo crear la empresa (verifica slug/correo únicos)"),
    });

    const updateTenant = useMutation({
        mutationFn: async (t: TenantRow) =>
            (
                await api.patch(`/tenants/${t.id}`, {
                    name: t.name,
                    plan: t.plan,
                    monthly_package_limit: Number(t.monthly_package_limit),
                    max_drivers: Number(t.max_drivers),
                    api_rate_limit: Number(t.api_rate_limit),
                    custom_domain: t.custom_domain,
                    coordinator_email: t.coordinator_email,
                    currency: t.currency,
                    tax_rate: Number(t.tax_rate),
                    package_prefix: t.package_prefix,
                })
            ).data,
        onSuccess: () => {
            toast.success("Empresa actualizada");
            setEditing(null);
            qc.invalidateQueries({ queryKey: ["tenants-admin"] });
        },
        onError: () => toast.error("Error actualizando empresa"),
    });

    const toggleStatus = useMutation({
        mutationFn: async ({ id, is_active }: { id: number; is_active: boolean }) =>
            (await api.patch(`/tenants/${id}/status`, { is_active, reason: is_active ? "" : "Suspendida desde consola SuperAdmin" })).data,
        onSuccess: () => {
            toast.success("Estado de la empresa actualizado");
            qc.invalidateQueries({ queryKey: ["tenants-admin"] });
            qc.invalidateQueries({ queryKey: ["platform-stats"] });
        },
        onError: () => toast.error("No se pudo cambiar el estado"),
    });

    const exportTenant = async (id: number, slug: string) => {
        try {
            const res = await api.get(`/tenants/${id}/export`, { responseType: "blob" });
            const url = URL.createObjectURL(res.data);
            const a = document.createElement("a");
            a.href = url;
            a.download = `protrack_${slug}_export.json`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Exportación Ley 1581 descargada");
        } catch {
            toast.error("Error exportando datos");
        }
    };

    const pct = (used: number, max: number) => (max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0);

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Plataforma SaaS · SuperAdmin"
                title="Consola Global Multi-Tenant"
                description="Control total sobre todas las empresas operadoras: métricas globales, planes, cuotas, suspensión inmediata y exportación Ley 1581."
            />

            {stats && (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
                    {[
                        ["Empresas", stats.total_tenants],
                        ["Activas", stats.active_tenants],
                        ["Usuarios", stats.total_users],
                        ["Conductores", stats.total_drivers],
                        ["Guías mes", stats.month_packages],
                        ["MRR COP", `$${Number(stats.mrr_cop || 0).toLocaleString("es-CO")}`],
                    ].map(([label, val]) => (
                        <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-4">
                            <p className="text-[11px] font-semibold uppercase text-slate-500">{label}</p>
                            <p className="mt-1 text-xl font-bold text-slate-900">{val}</p>
                        </div>
                    ))}
                </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="font-bold text-slate-900">Aprovisionar Nueva Empresa Operadora</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-4">
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Nombre empresa *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Slug único (ej. envios-sur) *" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
                    <select className="rounded-lg border px-3 py-2 text-sm" value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })}>
                        <option value="starter">Starter (5k guías/mes · 25 cond.)</option>
                        <option value="growth">Growth (25k guías/mes · 120 cond.)</option>
                        <option value="enterprise">Enterprise (100k guías/mes · 500 cond.)</option>
                    </select>
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Moneda (COP/USD/MXN)" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Correo alertas coordinador" value={form.coordinator_email} onChange={(e) => setForm({ ...form, coordinator_email: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Correo Admin inicial" value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2 text-sm" type="password" placeholder="Contraseña Admin (min 8)" value={form.admin_password} onChange={(e) => setForm({ ...form, admin_password: e.target.value })} />
                    <button
                        onClick={() => createTenant.mutate()}
                        disabled={createTenant.isPending || !form.name || !form.slug}
                        className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                    >
                        {createTenant.isPending ? "Creando..." : "+ Aprovisionar Empresa"}
                    </button>
                </div>
            </div>

            <div className="space-y-3">
                {isLoading ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                        Cargando empresas registradas...
                    </div>
                ) : (
                    tenants.map((t) => (
                        <div key={t.id} className={`rounded-2xl border p-5 bg-white ${t.is_active ? "border-slate-200" : "border-red-200 bg-red-50/30"}`}>
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-base font-bold text-slate-900">#{t.id} · {t.name}</span>
                                        <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-blue-800">{t.plan}</span>
                                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t.is_active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                                            {t.is_active ? "Activa" : "Suspendida"}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs text-slate-500">
                                        slug: <strong>{t.slug}</strong> · Prefijo: {t.package_prefix} · Moneda: {t.currency} · IVA: {(t.tax_rate * 100).toFixed(1)}% · Alertas: {t.coordinator_email || "—"}
                                        {t.custom_domain ? ` · Dominio: ${t.custom_domain}` : ""}
                                    </p>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        onClick={() => {
                                            setActiveTenantId(t.id);
                                            qc.invalidateQueries();
                                            toast.success(`Contexto cambiado a ${t.name}`);
                                        }}
                                        className="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 cursor-pointer"
                                    >
                                        Inspeccionar
                                    </button>
                                    <button
                                        onClick={() => setEditing({ ...t })}
                                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                                    >
                                        Editar / Cuotas
                                    </button>
                                    <button
                                        onClick={() => exportTenant(t.id, t.slug)}
                                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                                    >
                                        Exportar JSON
                                    </button>
                                    {t.id !== 1 && (
                                        <button
                                            onClick={() => toggleStatus.mutate({ id: t.id, is_active: !t.is_active })}
                                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white cursor-pointer ${t.is_active ? "bg-red-600 hover:bg-red-700" : "bg-emerald-600 hover:bg-emerald-700"}`}
                                        >
                                            {t.is_active ? "Suspender" : "Reactivar"}
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
                                <div>
                                    <div className="flex justify-between text-slate-600 mb-1">
                                        <span>Guías este mes</span>
                                        <span>{t.month_packages} / {t.monthly_package_limit}</span>
                                    </div>
                                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                                        <div className="h-full bg-blue-600" style={{ width: `${pct(t.month_packages, t.monthly_package_limit)}%` }} />
                                    </div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-slate-600 mb-1">
                                        <span>Conductores activos</span>
                                        <span>{t.active_drivers} / {t.max_drivers}</span>
                                    </div>
                                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                                        <div className="h-full bg-emerald-600" style={{ width: `${pct(t.active_drivers, t.max_drivers)}%` }} />
                                    </div>
                                </div>
                                <div>
                                    <div className="flex justify-between text-slate-600 mb-1">
                                        <span>Almacenamiento</span>
                                        <span>{t.used_storage_mb.toFixed(1)} MB / {t.storage_limit_mb} MB</span>
                                    </div>
                                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                                        <div className="h-full bg-amber-500" style={{ width: `${pct(t.used_storage_mb, t.storage_limit_mb)}%` }} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {editing && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 space-y-4 shadow-xl">
                        <h3 className="font-bold text-slate-900">Editar {editing.name}</h3>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <label className="space-y-1">
                                <span className="font-semibold text-slate-600">Nombre</span>
                                <input className="w-full rounded-lg border px-3 py-2" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                            </label>
                            <label className="space-y-1">
                                <span className="font-semibold text-slate-600">Plan</span>
                                <select className="w-full rounded-lg border px-3 py-2" value={editing.plan} onChange={(e) => setEditing({ ...editing, plan: e.target.value })}>
                                    <option value="starter">starter</option>
                                    <option value="growth">growth</option>
                                    <option value="enterprise">enterprise</option>
                                </select>
                            </label>
                            <label className="space-y-1">
                                <span className="font-semibold text-slate-600">Límite guías/mes</span>
                                <input type="number" className="w-full rounded-lg border px-3 py-2" value={editing.monthly_package_limit} onChange={(e) => setEditing({ ...editing, monthly_package_limit: Number(e.target.value) })} />
                            </label>
                            <label className="space-y-1">
                                <span className="font-semibold text-slate-600">Máx. conductores</span>
                                <input type="number" className="w-full rounded-lg border px-3 py-2" value={editing.max_drivers} onChange={(e) => setEditing({ ...editing, max_drivers: Number(e.target.value) })} />
                            </label>
                            <label className="space-y-1">
                                <span className="font-semibold text-slate-600">Rate limit API/min</span>
                                <input type="number" className="w-full rounded-lg border px-3 py-2" value={editing.api_rate_limit} onChange={(e) => setEditing({ ...editing, api_rate_limit: Number(e.target.value) })} />
                            </label>
                            <label className="space-y-1">
                                <span className="font-semibold text-slate-600">Dominio propio</span>
                                <input className="w-full rounded-lg border px-3 py-2" value={editing.custom_domain} onChange={(e) => setEditing({ ...editing, custom_domain: e.target.value })} />
                            </label>
                            <label className="space-y-1 col-span-2">
                                <span className="font-semibold text-slate-600">Correo alertas coordinador</span>
                                <input className="w-full rounded-lg border px-3 py-2" value={editing.coordinator_email} onChange={(e) => setEditing({ ...editing, coordinator_email: e.target.value })} />
                            </label>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button onClick={() => setEditing(null)} className="rounded-lg border px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer">Cancelar</button>
                            <button onClick={() => updateTenant.mutate(editing)} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer">Guardar cambios</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function SuperAdminPage() {
    return (
        <ProtectedRoute allowedRoles={["superadmin"]}>
            <SuperAdminConsole />
        </ProtectedRoute>
    );
}
