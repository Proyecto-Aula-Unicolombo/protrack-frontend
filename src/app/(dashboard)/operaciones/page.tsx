"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { PageHeader } from "@/modules/dashboard/components/PageHeader";
import { HybridMap } from "@/modules/shared/components/HybridMap";
import { ROUTES } from "@/modules/shared/constants/routes";
import { toast } from "sonner";

type TabKey = "routing" | "notifications" | "tenants" | "audit";

export default function OperacionesAvanzadasPage() {
    const qc = useQueryClient();
    const { user } = useAuthStore();
    const isSuperAdmin = user?.role === "superadmin";
    const [tab, setTab] = useState<TabKey>("routing");

    // VRP Optimizer state
    const [optResult, setOptResult] = useState<{
        total_distance_km: number;
        estimated_duration_min: number;
        polyline: [number, number][];
        ordered_waypoints: { label: string; latitude: number; longitude: number; priority?: string }[];
    } | null>(null);

    // Notification composer state
    const [notif, setNotif] = useState({ channel: "whatsapp", recipient: "", subject: "Tu paquete ProTrack está en camino", body: "" });

    // Tenant form state
    const [tenantForm, setTenantForm] = useState({ name: "", slug: "", plan: "growth", admin_email: "", admin_password: "" });

    const { data: notifications = [] } = useQuery({
        queryKey: ["notifications"],
        queryFn: async () => (await api.get("/notifications")).data?.data || [],
        enabled: tab === "notifications",
    });

    const { data: tenants = [] } = useQuery({
        queryKey: ["tenants"],
        queryFn: async () => (await api.get("/tenants")).data?.data || [],
        enabled: tab === "tenants" && isSuperAdmin,
    });

    const { data: auditLogs = [] } = useQuery({
        queryKey: ["audit-logs"],
        queryFn: async () => (await api.get("/audit-logs?limit=50")).data?.data || [],
        enabled: tab === "audit",
    });

    const runOptimize = useMutation({
        mutationFn: async () => {
            const res = await api.post("/routing/optimize", {
                origin: { label: "Centro Distribución Mamonal", latitude: 10.3525, longitude: -75.5021 },
                waypoints: [
                    { id: 1, label: "Bocagrande Cra 2", latitude: 10.4027, longitude: -75.5542, priority: "alta", weight_kg: 4.5 },
                    { id: 2, label: "Manga Calle Real", latitude: 10.4106, longitude: -75.5370, priority: "normal", weight_kg: 8.2 },
                    { id: 3, label: "Castillogrande Cra 12", latitude: 10.3941, longitude: -75.5553, priority: "urgente", weight_kg: 1.0 },
                    { id: 4, label: "Centro Histórico", latitude: 10.4258, longitude: -75.5498, priority: "normal", weight_kg: 6.0 },
                ],
            });
            return res.data.data;
        },
        onSuccess: (d) => {
            setOptResult(d);
            toast.success(`Ruta VRP optimizada: ${d.total_distance_km} km (~${d.estimated_duration_min} min)`);
        },
        onError: () => toast.error("Error ejecutando optimización de ruta"),
    });

    const sendNotif = useMutation({
        mutationFn: async () => (await api.post("/notifications/send", notif)).data,
        onSuccess: (res) => {
            toast.success(`Notificación procesada (${res.status})`);
            qc.invalidateQueries({ queryKey: ["notifications"] });
            setNotif({ ...notif, recipient: "", body: "" });
        },
        onError: () => toast.error("Error enviando notificación"),
    });

    const createTenant = useMutation({
        mutationFn: async () => (await api.post("/tenants", tenantForm)).data,
        onSuccess: () => {
            toast.success("Tenant SaaS aprovisionado");
            qc.invalidateQueries({ queryKey: ["tenants"] });
            setTenantForm({ name: "", slug: "", plan: "growth", admin_email: "", admin_password: "" });
        },
        onError: () => toast.error("No se pudo crear el tenant"),
    });

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Horizontes 2 · 3 · 4"
                title="Optimización de Rutas, Omnicanalidad, SaaS Multi-Tenant y Auditoría"
                description="Consola avanzada de inteligencia de rutas VRP/OSRM, notificaciones Push/WhatsApp/SMS, operadores SaaS y auditoría RN-35."
            />

            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                {(
                    [
                        ["routing", "Optimizador VRP & ETA (H2)"],
                        ["notifications", "Omnicanalidad (H3)"],
                        ...(isSuperAdmin ? ([["tenants", "SaaS Multi-Tenant (H4)"]] as [TabKey, string][]) : []),
                        ...(isSuperAdmin || user?.role === "admin" ? ([["audit", "Auditoría 12 Meses (RN-35)"]] as [TabKey, string][]) : []),
                    ] as [TabKey, string][]
                ).map(([key, label]) => (
                    <button
                        key={key}
                        onClick={() => setTab(key)}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
                            tab === key ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {tab === "routing" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h3 className="font-bold text-slate-900">Motor de Enrutamiento CVRP (Nearest-Neighbor + 2-Opt + OSRM)</h3>
                            <p className="text-xs text-slate-500">Prioriza entregas urgentes/Express y minimiza distancia urbana en Cartagena.</p>
                        </div>
                        <button
                            onClick={() => runOptimize.mutate()}
                            disabled={runOptimize.isPending}
                            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                            {runOptimize.isPending ? "Optimizando..." : "Ejecutar Optimización de Ruta"}
                        </button>
                    </div>

                    {optResult && (
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                            <div className="lg:col-span-5 space-y-2">
                                <div className="rounded-xl bg-blue-50 p-3 text-xs text-blue-900 font-semibold">
                                    Distancia total: {optResult.total_distance_km} km · ETA estimado: {optResult.estimated_duration_min} min
                                </div>
                                {optResult.ordered_waypoints.map((w, i) => (
                                    <div key={i} className="rounded-xl border border-slate-200 p-3 text-xs flex items-center justify-between">
                                        <span><strong>#{i + 1}</strong> {w.label}</span>
                                        <span className="rounded bg-slate-100 px-2 py-0.5 uppercase text-[10px]">{w.priority || "normal"}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="lg:col-span-7">
                                <HybridMap
                                    height="360px"
                                    fitKey={`vrp-${optResult.total_distance_km}-${optResult.ordered_waypoints.length}`}
                                    snappedSource="osrm_route"
                                    markers={[
                                        {
                                            id: "vrp-origin",
                                            position: { lat: 10.3525, lng: -75.5021 },
                                            kind: "origin",
                                            title: "Centro Distribución Mamonal",
                                            subtitle: "Punto de salida",
                                            color: "slate",
                                        },
                                        ...optResult.ordered_waypoints.map((w, i) => ({
                                            id: `wp-${i}`,
                                            position: { lat: w.latitude, lng: w.longitude },
                                            kind: "waypoint" as const,
                                            label: String(i + 1),
                                            title: `Parada #${i + 1} — ${w.label}`,
                                            badge: w.priority ? w.priority.toUpperCase() : "NORMAL",
                                            color: w.priority === "urgente" ? ("red" as const) : ("blue" as const),
                                        })),
                                    ]}
                                    routePath={optResult.polyline.map(([lat, lng]) => ({ lat, lng }))}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {tab === "notifications" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                    <h3 className="font-bold text-slate-900">Despacho Omnicanal (WhatsApp · SMS · Push FCM · Email)</h3>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <select className="rounded-lg border px-3 py-2 text-sm" value={notif.channel} onChange={(e) => setNotif({ ...notif, channel: e.target.value })}>
                            <option value="whatsapp">WhatsApp Business</option>
                            <option value="sms">SMS (Twilio)</option>
                            <option value="push">Push Móvil (FCM)</option>
                            <option value="email">Correo Electrónico (SMTP)</option>
                        </select>
                        <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Teléfono / Correo / FCM Token" value={notif.recipient} onChange={(e) => setNotif({ ...notif, recipient: e.target.value })} />
                        <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Asunto" value={notif.subject} onChange={(e) => setNotif({ ...notif, subject: e.target.value })} />
                        <textarea className="rounded-lg border px-3 py-2 text-sm md:col-span-3" rows={2} placeholder="Mensaje para el destinatario o conductor..." value={notif.body} onChange={(e) => setNotif({ ...notif, body: e.target.value })} />
                    </div>
                    <button onClick={() => sendNotif.mutate()} disabled={!notif.recipient || !notif.body} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-40">
                        Enviar Notificación
                    </button>

                    <div className="space-y-2 pt-4 border-t">
                        <h4 className="text-xs font-semibold uppercase text-slate-500">Historial de Envíos ({notifications.length})</h4>
                        {notifications.map((n: { id: number; channel: string; recipient: string; status: string; body: string; created_at: string }) => (
                            <div key={n.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs flex justify-between">
                                <div>
                                    <span className="font-bold uppercase text-blue-700">{n.channel}</span> → {n.recipient}
                                    <p className="text-slate-600 mt-0.5">{n.body}</p>
                                </div>
                                <span className="font-semibold text-slate-700">{n.status}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === "tenants" && isSuperAdmin && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-bold text-slate-900">Operadores Logísticos SaaS (Multi-Tenant)</h3>
                        <Link href={ROUTES.dashboard.superadmin} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white">
                            Abrir Consola Completa SuperAdmin →
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                        <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Nombre del Operador *" value={tenantForm.name} onChange={(e) => setTenantForm({ ...tenantForm, name: e.target.value })} />
                        <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Slug único (ej. caribe-express) *" value={tenantForm.slug} onChange={(e) => setTenantForm({ ...tenantForm, slug: e.target.value })} />
                        <select className="rounded-lg border px-3 py-2 text-sm" value={tenantForm.plan} onChange={(e) => setTenantForm({ ...tenantForm, plan: e.target.value })}>
                            <option value="starter">Starter (5k guías/mes)</option>
                            <option value="growth">Growth (25k guías/mes)</option>
                            <option value="enterprise">Enterprise (Ilimitado)</option>
                        </select>
                        <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Correo Admin inicial" value={tenantForm.admin_email} onChange={(e) => setTenantForm({ ...tenantForm, admin_email: e.target.value })} />
                        <input className="rounded-lg border px-3 py-2 text-sm" type="password" placeholder="Contraseña Admin inicial" value={tenantForm.admin_password} onChange={(e) => setTenantForm({ ...tenantForm, admin_password: e.target.value })} />
                        <button onClick={() => createTenant.mutate()} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
                            Aprovisionar Tenant
                        </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 pt-3">
                        {tenants.map((t: { id: number; name: string; slug: string; plan: string; used_packages: number; monthly_package_limit: number; active_drivers: number }) => (
                            <div key={t.id} className="rounded-xl border border-slate-200 p-4 text-sm">
                                <div className="flex justify-between">
                                    <span className="font-bold text-slate-900">{t.name}</span>
                                    <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold uppercase text-blue-800">{t.plan}</span>
                                </div>
                                <p className="text-xs text-slate-500 mt-1">slug: {t.slug} · Conductores: {t.active_drivers} · Guías: {t.used_packages}/{t.monthly_package_limit}</p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === "audit" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                    <h3 className="font-bold text-slate-900">Registro de Auditoría Inmutable (RN-35 · Retención 12 Meses)</h3>
                    {auditLogs.length === 0 ? (
                        <p className="text-sm text-slate-500">Sin eventos de auditoría registrados todavía.</p>
                    ) : (
                        <div className="space-y-2">
                            {auditLogs.map((a: { id: number; actor_role: string; action: string; entity_type: string; entity_id: string; ip_address: string; created_at: string }) => (
                                <div key={a.id} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs flex justify-between">
                                    <span><strong>{a.action}</strong> ({a.entity_type} #{a.entity_id}) · {a.actor_role} · IP {a.ip_address}</span>
                                    <span className="text-slate-500">{new Date(a.created_at).toLocaleString("es-CO")}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
