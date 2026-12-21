"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/apiClient";
import { ProtectedRoute } from "@/modules/auth/components/ProtectRoute";
import { PageHeader } from "@/modules/dashboard/components/PageHeader";

type Tab = "branding" | "integrations" | "invitations" | "billing";

function EmpresaSettingsContent() {
    const qc = useQueryClient();
    const [tab, setTab] = useState<Tab>("branding");
    const [settings, setSettings] = useState({
        name: "",
        logo_url: "",
        primary_color: "#0B5FFF",
        secondary_color: "#0F172A",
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

    const { data: plans = [] } = useQuery({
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

    const saveSettings = useMutation({
        mutationFn: async () => (await api.put("/tenant/settings", { ...settings, tax_rate: Number(settings.tax_rate) })).data,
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
            (await api.post("/tenant/subscription/change-plan", { plan_code, billing_cycle: "monthly" })).data,
        onSuccess: (res) => {
            toast.success(`Solicitud creada: factura ${res.invoice_number}`);
            qc.invalidateQueries({ queryKey: ["tenant-subscription"] });
            qc.invalidateQueries({ queryKey: ["own-tenant-settings"] });
        },
        onError: () => toast.error("Error cambiando de plan"),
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
                <div className="space-y-4">
                    {subscription && (
                        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-5 text-sm">
                            <p className="font-bold text-blue-900">Plan actual: <span className="uppercase">{subscription.plan_code}</span> ({subscription.status})</p>
                            <p className="text-xs text-blue-800 mt-1">
                                Vigencia hasta: {new Date(subscription.current_period_end).toLocaleDateString("es-CO")} · Valor: ${Number(subscription.price_cop || 0).toLocaleString("es-CO")} COP/{subscription.billing_cycle}
                            </p>
                        </div>
                    )}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {plans.map((p: { code: string; name: string; description: string; monthly_price_cop: number; monthly_package_limit: number; max_drivers: number }) => (
                            <div key={p.code} className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
                                <div>
                                    <h4 className="font-bold text-slate-900">{p.name}</h4>
                                    <p className="text-xs text-slate-500 mt-1">{p.description}</p>
                                    <p className="text-xl font-bold text-slate-900 mt-3">${Number(p.monthly_price_cop).toLocaleString("es-CO")} <span className="text-xs font-normal text-slate-500">COP/mes</span></p>
                                    <p className="text-xs text-slate-600 mt-2">{p.monthly_package_limit} guías/mes · {p.max_drivers} conductores</p>
                                </div>
                                <button
                                    onClick={() => changePlan.mutate(p.code)}
                                    disabled={subscription?.plan_code === p.code}
                                    className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer"
                                >
                                    {subscription?.plan_code === p.code ? "Plan actual" : "Cambiar a " + p.name}
                                </button>
                            </div>
                        ))}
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
