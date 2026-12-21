"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/apiClient";
import { ProtectedRoute } from "@/modules/auth/components/ProtectRoute";
import { PageHeader } from "@/modules/dashboard/components/PageHeader";
import { useAuthStore } from "@/modules/auth/login/store/authStore";

type Tab = "branding" | "integrations" | "invitations" | "billing";

interface PlanItem {
    code: string;
    name: string;
    description: string;
    monthly_price_cop: number;
    annual_price_cop: number;
    monthly_package_limit: number;
    max_drivers: number;
    storage_limit_mb: number;
    features?: Record<string, boolean>;
}

interface SaasInvoiceItem {
    id: number;
    invoice_number: string;
    plan_code: string;
    billing_cycle: string;
    total_amount: number;
    currency: string;
    status: string;
    checkout_url: string;
    paid_at?: string;
    created_at: string;
}

const FEATURE_LABELS: Record<string, string> = {
    vrp_routing: "Optimización VRP",
    omnichannel: "WhatsApp / SMS / Push",
    ecommerce: "Shopify / Woo / VTEX",
    b2b_portal: "Portal B2B",
    audit_export: "Auditoría y Exportaciones",
    custom_domain: "Dominio Propio",
};

function QuotaBar({ label, used, limit, unit }: { label: string; used: number; limit: number; unit?: string }) {
    const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
    const barColor = pct >= 90 ? "bg-rose-600" : pct >= 70 ? "bg-amber-500" : "bg-blue-600";
    return (
        <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
                <span className="font-semibold text-slate-700">{label}</span>
                <span className="text-slate-600">
                    {used.toLocaleString("es-CO")} / {limit > 0 ? limit.toLocaleString("es-CO") : "Ilimitado"} {unit || ""}
                </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${limit > 0 ? pct : 10}%` }} />
            </div>
        </div>
    );
}

function EmpresaSettingsContent() {
    const qc = useQueryClient();
    const { user } = useAuthStore();
    const isSuperAdmin = user?.role === "superadmin";

    const [tab, setTab] = useState<Tab>("branding");
    const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
    const [settings, setSettings] = useState({
        name: "",
        logo_url: "",
        primary_color: "#0B5FFF",
        secondary_color: "#0F172A",
        custom_domain: "",
        support_email: "",
        support_phone: "",
        coordinator_email: "",
        tax_id: "",
        address: "",
        timezone: "America/Bogota",
        currency: "COP",
        tax_rate: 0.19,
        package_prefix: "PTK",
    });
    const [inviteForm, setInviteForm] = useState({ email: "", role: "coord" });
    const [integForm, setIntegForm] = useState({ provider: "smtp", host: "", port: "587", from: "", secret_key: "" });

    const { data: tenantData } = useQuery({
        queryKey: ["own-tenant-settings"],
        queryFn: async () => (await api.get("/tenant/settings")).data?.data,
    });

    const { data: integrations = [] } = useQuery({
        queryKey: ["tenant-integrations"],
        queryFn: async () => (await api.get("/tenant/integrations")).data?.data || [],
        enabled: tab === "integrations",
    });

    const { data: invitations = [] } = useQuery({
        queryKey: ["tenant-invitations"],
        queryFn: async () => (await api.get("/tenant/invitations")).data?.data || [],
        enabled: tab === "invitations",
    });

    const { data: subscription } = useQuery({
        queryKey: ["tenant-subscription"],
        queryFn: async () => (await api.get("/tenant/subscription")).data?.data,
        enabled: tab === "billing",
    });

    const { data: plans = [] } = useQuery<PlanItem[]>({
        queryKey: ["public-plans"],
        queryFn: async () => (await api.get("/public/plans")).data?.data || [],
        enabled: tab === "billing",
    });

    useEffect(() => {
        if (tenantData) {
            setSettings({
                name: tenantData.name || "",
                logo_url: tenantData.logo_url || "",
                primary_color: tenantData.primary_color || "#0B5FFF",
                secondary_color: tenantData.secondary_color || "#0F172A",
                custom_domain: tenantData.custom_domain || "",
                support_email: tenantData.support_email || "",
                support_phone: tenantData.support_phone || "",
                coordinator_email: tenantData.coordinator_email || "",
                tax_id: tenantData.tax_id || "",
                address: tenantData.address || "",
                timezone: tenantData.timezone || "America/Bogota",
                currency: tenantData.currency || "COP",
                tax_rate: tenantData.tax_rate ?? 0.19,
                package_prefix: tenantData.package_prefix || "PTK",
            });
        }
    }, [tenantData]);

    const canCustomDomain = isSuperAdmin || Boolean(tenantData?.features?.custom_domain);

    const saveSettings = useMutation({
        mutationFn: async () => {
            const payload: Record<string, unknown> = {
                ...settings,
                tax_rate: Number(settings.tax_rate),
            };
            if (!canCustomDomain) {
                delete payload.custom_domain;
            }
            return (await api.put("/tenant/settings", payload)).data;
        },
        onSuccess: () => {
            toast.success("Configuración guardada");
            qc.invalidateQueries({ queryKey: ["own-tenant-settings"] });
        },
        onError: () => toast.error("Error guardando configuración"),
    });

    const saveIntegration = useMutation({
        mutationFn: async () =>
            (
                await api.put("/tenant/integrations", {
                    provider: integForm.provider,
                    config: { host: integForm.host, port: integForm.port, from: integForm.from },
                    secrets: integForm.secret_key ? { api_key: integForm.secret_key } : {},
                })
            ).data,
        onSuccess: () => {
            toast.success("Integración cifrada con AES-256-GCM guardada");
            qc.invalidateQueries({ queryKey: ["tenant-integrations"] });
            setIntegForm({ ...integForm, secret_key: "" });
        },
        onError: () => toast.error("Error guardando integración"),
    });

    const sendInvite = useMutation({
        mutationFn: async () => (await api.post("/tenant/invitations", inviteForm)).data,
        onSuccess: (res) => {
            toast.success("Invitación creada");
            if (res?.invite_url) navigator.clipboard?.writeText(res.invite_url).catch(() => {});
            qc.invalidateQueries({ queryKey: ["tenant-invitations"] });
            setInviteForm({ email: "", role: "coord" });
        },
        onError: () => toast.error("Error enviando invitación"),
    });

    const changePlan = useMutation({
        mutationFn: async (plan_code: string) =>
            (await api.post("/tenant/subscription/change-plan", { plan_code, billing_cycle: billingCycle })).data,
        onSuccess: (res) => {
            toast.success(`Solicitud creada: factura ${res.invoice_number}`);
            qc.invalidateQueries({ queryKey: ["tenant-subscription"] });
            qc.invalidateQueries({ queryKey: ["own-tenant-settings"] });
        },
        onError: () => toast.error("Error cambiando de plan"),
    });

    const cancelSub = useMutation({
        mutationFn: async () => (await api.post("/tenant/subscription/cancel")).data,
        onSuccess: () => {
            toast.success("La suscripción se cancelará al finalizar el periodo actual");
            qc.invalidateQueries({ queryKey: ["tenant-subscription"] });
            qc.invalidateQueries({ queryKey: ["auth-me"] });
        },
        onError: () => toast.error("No se pudo programar la cancelación"),
    });

    const reactivateSub = useMutation({
        mutationFn: async () => (await api.post("/tenant/subscription/reactivate")).data,
        onSuccess: () => {
            toast.success("Renovación automática reactivada");
            qc.invalidateQueries({ queryKey: ["tenant-subscription"] });
            qc.invalidateQueries({ queryKey: ["auth-me"] });
        },
        onError: () => toast.error("No se pudo reactivar la renovación"),
    });

    const exportOwn = async () => {
        try {
            const res = await api.get("/tenant/export", { responseType: "blob" });
            const url = URL.createObjectURL(res.data);
            const a = document.createElement("a");
            a.href = url;
            a.download = `protrack_${settings.name || "empresa"}_export.json`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success("Datos exportados (Ley 1581)");
        } catch {
            toast.error("Error exportando datos");
        }
    };

    const invoices: SaasInvoiceItem[] = subscription?.invoices || [];
    const featuresMap: Record<string, boolean> = tenantData?.features || {};
    const usage = tenantData?.usage || { month_packages: 0, active_drivers: 0, used_storage_mb: 0 };

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Configuración de Empresa"
                title="Marca Blanca, Integraciones, Equipo y Suscripción"
                description="Todo lo que configures aquí aplica exclusivamente a tu empresa y está aislado de los demás operadores."
            />

            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                {([
                    ["branding", "Empresa y Marca Blanca"],
                    ["integrations", "Integraciones Cifradas"],
                    ["invitations", "Equipo e Invitaciones"],
                    ["billing", "Plan y Facturación SaaS"],
                ] as [Tab, string][]).map(([k, lbl]) => (
                    <button
                        key={k}
                        onClick={() => setTab(k)}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${tab === k ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-700"}`}
                    >
                        {lbl}
                    </button>
                ))}
                <button onClick={exportOwn} className="ml-auto rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    Exportar datos (Ley 1581)
                </button>
            </div>

            {tab === "branding" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-sm">
                        <label className="space-y-1">
                            <span className="text-xs font-semibold text-slate-600">Nombre comercial</span>
                            <input className="w-full rounded-lg border px-3 py-2" value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} />
                        </label>
                        <label className="space-y-1">
                            <span className="text-xs font-semibold text-slate-600">NIT / Tax ID</span>
                            <input className="w-full rounded-lg border px-3 py-2" value={settings.tax_id} onChange={(e) => setSettings({ ...settings, tax_id: e.target.value })} />
                        </label>
                        <label className="space-y-1">
                            <span className="text-xs font-semibold text-slate-600">Correo de alertas coordinador</span>
                            <input className="w-full rounded-lg border px-3 py-2" value={settings.coordinator_email} onChange={(e) => setSettings({ ...settings, coordinator_email: e.target.value })} />
                        </label>
                        <label className="space-y-1">
                            <span className="text-xs font-semibold text-slate-600">URL del Logo</span>
                            <input className="w-full rounded-lg border px-3 py-2" placeholder="https://..." value={settings.logo_url} onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })} />
                        </label>
                        <label className="space-y-1">
                            <span className="text-xs font-semibold text-slate-600">Color primario</span>
                            <input type="color" className="h-10 w-full rounded-lg border p-1" value={settings.primary_color} onChange={(e) => setSettings({ ...settings, primary_color: e.target.value })} />
                        </label>
                        <label className="space-y-1">
                            <span className="text-xs font-semibold text-slate-600">Prefijo de guías</span>
                            <input className="w-full rounded-lg border px-3 py-2" value={settings.package_prefix} onChange={(e) => setSettings({ ...settings, package_prefix: e.target.value.toUpperCase() })} />
                        </label>
                        <label className="space-y-1">
                            <span className="text-xs font-semibold text-slate-600">Moneda</span>
                            <input className="w-full rounded-lg border px-3 py-2" value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value.toUpperCase() })} />
                        </label>
                        <label className="space-y-1">
                            <span className="text-xs font-semibold text-slate-600">Tasa de impuesto (ej. 0.19)</span>
                            <input type="number" step="0.01" className="w-full rounded-lg border px-3 py-2" value={settings.tax_rate} onChange={(e) => setSettings({ ...settings, tax_rate: Number(e.target.value) })} />
                        </label>
                        <label className="space-y-1">
                            <span className="text-xs font-semibold text-slate-600">Zona horaria</span>
                            <input className="w-full rounded-lg border px-3 py-2" value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} />
                        </label>
                        <label className="space-y-1 md:col-span-2">
                            <span className="text-xs font-semibold text-slate-600">
                                Dominio propio (CNAME){" "}
                                {!canCustomDomain && <span className="text-amber-700 font-normal">· Requiere plan ENTERPRISE</span>}
                            </span>
                            <input
                                className="w-full rounded-lg border px-3 py-2 disabled:bg-slate-100 disabled:text-slate-400"
                                placeholder="rastreo.tuempresa.com"
                                disabled={!canCustomDomain}
                                value={settings.custom_domain}
                                onChange={(e) => setSettings({ ...settings, custom_domain: e.target.value })}
                            />
                        </label>
                    </div>
                    <button onClick={() => saveSettings.mutate()} className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer">
                        Guardar configuración
                    </button>
                </div>
            )}

            {tab === "integrations" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                    <h3 className="font-bold text-slate-900">Credenciales Externas Propias (cifradas con AES-256-GCM)</h3>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-sm">
                        <select className="rounded-lg border px-3 py-2" value={integForm.provider} onChange={(e) => setIntegForm({ ...integForm, provider: e.target.value })}>
                            <option value="smtp">SMTP (Correo propio)</option>
                            <option value="whatsapp">WhatsApp Business</option>
                            <option value="twilio">Twilio SMS</option>
                            <option value="fcm">Firebase Push (FCM)</option>
                            <option value="wompi">Wompi</option>
                            <option value="stripe">Stripe</option>
                            <option value="google_maps">Google Maps</option>
                        </select>
                        <input className="rounded-lg border px-3 py-2" placeholder="Host / Endpoint / From" value={integForm.host} onChange={(e) => setIntegForm({ ...integForm, host: e.target.value })} />
                        <input type="password" className="rounded-lg border px-3 py-2" placeholder="API Key / Token secreto" value={integForm.secret_key} onChange={(e) => setIntegForm({ ...integForm, secret_key: e.target.value })} />
                    </div>
                    <button onClick={() => saveIntegration.mutate()} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
                        Guardar integración
                    </button>
                    <div className="space-y-2 pt-3 border-t">
                        {integrations.map((i: { provider: string; has_secrets: boolean; is_active: boolean }) => (
                            <div key={i.provider} className="flex justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
                                <span className="font-bold uppercase">{i.provider}</span>
                                <span>{i.has_secrets ? "Secreto cifrado ✓" : "Sin secreto"} · {i.is_active ? "Activa" : "Inactiva"}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === "invitations" && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                    <h3 className="font-bold text-slate-900">Invitar Miembros a tu Empresa</h3>
                    <div className="flex flex-wrap gap-3">
                        <input className="flex-1 min-w-[220px] rounded-lg border px-3 py-2 text-sm" placeholder="correo@empresa.com" value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} />
                        <select className="rounded-lg border px-3 py-2 text-sm" value={inviteForm.role} onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}>
                            <option value="coord">Coordinador</option>
                            <option value="admin">Administrador</option>
                            <option value="driver">Conductor</option>
                            <option value="sender">Empresa B2B</option>
                        </select>
                        <button onClick={() => sendInvite.mutate()} disabled={!inviteForm.email} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-40">
                            Enviar invitación
                        </button>
                    </div>
                    <div className="space-y-2 pt-3 border-t">
                        {invitations.map((inv: { id: number; email: string; role: string; accepted: boolean; expires_at: string }) => (
                            <div key={inv.id} className="flex justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
                                <span><strong>{inv.email}</strong> · {inv.role}</span>
                                <span>{inv.accepted ? "Aceptada ✓" : `Expira: ${new Date(inv.expires_at).toLocaleDateString("es-CO")}`}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {tab === "billing" && (
                <div className="space-y-6">
                    {subscription && (
                        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 flex flex-wrap items-center justify-between gap-4">
                            <div className="text-sm">
                                <p className="font-bold text-blue-900">
                                    Plan actual: <span className="uppercase">{subscription.plan_code}</span>{" "}
                                    <span className="ml-2 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold uppercase text-blue-800 border border-blue-200">
                                        {subscription.status}
                                    </span>
                                </p>
                                <p className="text-xs text-blue-800 mt-1">
                                    Vigencia hasta: {new Date(subscription.current_period_end).toLocaleDateString("es-CO")} · Valor: ${Number(subscription.price_cop || 0).toLocaleString("es-CO")} COP/{subscription.billing_cycle}
                                </p>
                                {subscription.cancel_at_period_end && (
                                    <p className="text-xs font-semibold text-amber-800 mt-1">
                                        Cancelación programada al finalizar el periodo actual.
                                    </p>
                                )}
                            </div>
                            <div className="flex gap-2">
                                {tenantData?.id !== 1 && !subscription.cancel_at_period_end && (
                                    <button
                                        onClick={() => cancelSub.mutate()}
                                        disabled={cancelSub.isPending}
                                        className="rounded-lg border border-rose-300 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 cursor-pointer disabled:opacity-50"
                                    >
                                        Cancelar suscripción
                                    </button>
                                )}
                                {subscription.cancel_at_period_end && (
                                    <button
                                        onClick={() => reactivateSub.mutate()}
                                        disabled={reactivateSub.isPending}
                                        className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                                    >
                                        Reactivar renovación
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Quota usage bars + active feature badges */}
                    {tenantData && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
                            <h3 className="text-sm font-bold text-slate-900">Uso de cuotas y módulos incluidos</h3>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                <QuotaBar
                                    label="Guías este mes"
                                    used={Number(usage.month_packages || 0)}
                                    limit={Number(tenantData.monthly_package_limit || 0)}
                                />
                                <QuotaBar
                                    label="Conductores activos"
                                    used={Number(usage.active_drivers || 0)}
                                    limit={Number(tenantData.max_drivers || 0)}
                                />
                                <QuotaBar
                                    label="Almacenamiento"
                                    used={Number(Number(usage.used_storage_mb || 0).toFixed(2))}
                                    limit={Number(tenantData.storage_limit_mb || 0)}
                                    unit="MB"
                                />
                            </div>
                            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                                {Object.entries(FEATURE_LABELS).map(([key, label]) => {
                                    const enabled = featuresMap[key] !== false;
                                    return (
                                        <span
                                            key={key}
                                            className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                                                enabled
                                                    ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                                                    : "bg-slate-50 border-slate-200 text-slate-400 line-through"
                                            }`}
                                        >
                                            {enabled ? "✓ " : "✕ "}
                                            {label}
                                        </span>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Billing cycle toggle */}
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <h3 className="text-sm font-bold text-slate-900">Planes disponibles</h3>
                        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
                            <button
                                onClick={() => setBillingCycle("monthly")}
                                className={`rounded-lg px-3 py-1.5 cursor-pointer ${billingCycle === "monthly" ? "bg-slate-900 text-white" : "text-slate-600"}`}
                            >
                                Mensual
                            </button>
                            <button
                                onClick={() => setBillingCycle("annual")}
                                className={`rounded-lg px-3 py-1.5 cursor-pointer ${billingCycle === "annual" ? "bg-blue-600 text-white" : "text-slate-600"}`}
                            >
                                Anual (2 meses gratis)
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {plans.map((p) => {
                            const price = billingCycle === "annual" ? p.annual_price_cop : p.monthly_price_cop;
                            const suffix = billingCycle === "annual" ? "COP/año" : "COP/mes";
                            const isCurrent = subscription?.plan_code === p.code && subscription?.billing_cycle === billingCycle;
                            return (
                                <div key={p.code} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
                                    <div>
                                        <h4 className="font-bold text-slate-900">{p.name}</h4>
                                        <p className="text-xs text-slate-500 mt-1">{p.description}</p>
                                        <p className="text-xl font-bold text-slate-900 mt-3">
                                            ${Number(price).toLocaleString("es-CO")}{" "}
                                            <span className="text-xs font-normal text-slate-500">{suffix}</span>
                                        </p>
                                        <p className="text-xs text-slate-600 mt-2">
                                            {p.monthly_package_limit.toLocaleString("es-CO")} guías/mes · {p.max_drivers} conductores · {(p.storage_limit_mb / 1024).toFixed(0)} GB
                                        </p>
                                    </div>
                                    <button
                                        onClick={() => changePlan.mutate(p.code)}
                                        disabled={isCurrent || changePlan.isPending}
                                        className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                                    >
                                        {isCurrent ? "Plan y ciclo actual" : `Cambiar a ${p.name}`}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {/* SaaS Invoices table */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                        <h3 className="text-sm font-bold text-slate-900">Historial de facturas SaaS</h3>
                        {invoices.length === 0 ? (
                            <p className="text-xs text-slate-500">Aún no se han generado facturas SaaS para esta empresa.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-slate-200 text-slate-500">
                                        <tr>
                                            <th className="py-2 pr-3">Factura</th>
                                            <th className="py-2 pr-3">Plan</th>
                                            <th className="py-2 pr-3">Ciclo</th>
                                            <th className="py-2 pr-3">Total</th>
                                            <th className="py-2 pr-3">Estado</th>
                                            <th className="py-2 text-right">Acción</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {invoices.map((inv) => (
                                            <tr key={inv.id}>
                                                <td className="py-2.5 pr-3 font-mono font-semibold text-slate-800">{inv.invoice_number}</td>
                                                <td className="py-2.5 pr-3 uppercase">{inv.plan_code}</td>
                                                <td className="py-2.5 pr-3">{inv.billing_cycle === "annual" ? "Anual" : "Mensual"}</td>
                                                <td className="py-2.5 pr-3 font-semibold">${Number(inv.total_amount).toLocaleString("es-CO")} {inv.currency}</td>
                                                <td className="py-2.5 pr-3">
                                                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase ${inv.status === "paid" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                                                        {inv.status === "paid" ? "Pagada" : inv.status}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 text-right">
                                                    {inv.status !== "paid" && inv.checkout_url ? (
                                                        <a
                                                            href={inv.checkout_url}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="inline-block rounded-lg bg-blue-600 px-3 py-1 text-[11px] font-semibold text-white"
                                                        >
                                                            Pagar
                                                        </a>
                                                    ) : (
                                                        <span className="text-slate-400">
                                                            {inv.paid_at ? new Date(inv.paid_at).toLocaleDateString("es-CO") : "—"}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default function EmpresaSettingsPage() {
    return (
        <ProtectedRoute allowedRoles={["admin", "superadmin"]}>
            <EmpresaSettingsContent />
        </ProtectedRoute>
    );
}
