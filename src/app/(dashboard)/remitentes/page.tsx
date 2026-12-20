"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { PageHeader } from "@/modules/dashboard/components/PageHeader";
import { toast } from "sonner";

interface SenderItem {
    id: number;
    name: string;
    document: string;
    email: string;
    phone_number: string;
    api_key_prefix: string;
    is_active: boolean;
    plan_tier: string;
    total_packages: number;
    total_billed: number;
    total_paid: number;
}

export default function RemitentesB2BPage() {
    const qc = useQueryClient();
    const [showCreate, setShowCreate] = useState(false);
    const [revealedKey, setRevealedKey] = useState<string | null>(null);
    const [form, setForm] = useState({
        name: "",
        document: "",
        address: "",
        phone_number: "",
        email: "",
        plan_tier: "standard",
        portal_password: "",
    });
    const [ecomForm, setEcomForm] = useState({
        sender_id: "",
        platform: "shopify",
        store_url: "",
    });

    const { data, isLoading } = useQuery({
        queryKey: ["b2b-senders"],
        queryFn: async () => (await api.get("/senders?limit=50")).data,
    });

    const { data: ecomData } = useQuery({
        queryKey: ["ecommerce-integrations"],
        queryFn: async () => (await api.get("/integrations/ecommerce")).data?.data || [],
    });

    const createSender = useMutation({
        mutationFn: async () => (await api.post("/senders", form)).data,
        onSuccess: (res) => {
            setRevealedKey(res.data?.api_key || null);
            setShowCreate(false);
            setForm({ name: "", document: "", address: "", phone_number: "", email: "", plan_tier: "standard", portal_password: "" });
            qc.invalidateQueries({ queryKey: ["b2b-senders"] });
            toast.success("Empresa B2B registrada y API Key generada");
        },
        onError: () => toast.error("No se pudo crear el remitente B2B"),
    });

    const rotateKey = useMutation({
        mutationFn: async (id: number) => (await api.post(`/senders/${id}/rotate-key`)).data,
        onSuccess: (res) => {
            setRevealedKey(res.api_key);
            qc.invalidateQueries({ queryKey: ["b2b-senders"] });
            toast.success("API Key rotada correctamente");
        },
        onError: () => toast.error("Error rotando API Key"),
    });

    const toggleStatus = useMutation({
        mutationFn: async ({ id, is_active }: { id: number; is_active: boolean }) =>
            api.patch(`/senders/${id}/status`, { is_active }),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ["b2b-senders"] });
            toast.success("Estado de acceso API actualizado");
        },
    });

    const generateInvoice = useMutation({
        mutationFn: async (senderId: number) => (await api.post("/invoices/generate", { sender_id: senderId })).data,
        onSuccess: (res) => toast.success(`Factura ${res.data?.invoice_number} generada por COP $${Number(res.data?.total_amount || 0).toLocaleString("es-CO")}`),
        onError: (err: unknown) => {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Sin fletes pendientes por facturar";
            toast.error(msg);
        },
    });

    const createEcom = useMutation({
        mutationFn: async () =>
            (await api.post("/integrations/ecommerce", {
                sender_id: Number(ecomForm.sender_id),
                platform: ecomForm.platform,
                store_url: ecomForm.store_url,
            })).data,
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ["ecommerce-integrations"] });
            setEcomForm({ sender_id: "", platform: "shopify", store_url: "" });
            toast.success("Conector E-Commerce creado");
        },
        onError: () => toast.error("Error creando conector E-Commerce"),
    });

    const senders: SenderItem[] = data?.items || [];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <PageHeader
                    eyebrow="Ecosistema B2B"
                    title="Empresas Remitentes, API Keys y E-Commerce"
                    description="Gestiona claves X-API-Key revocables/rotables, facturación consolidada y webhooks Shopify/WooCommerce/VTEX."
                />
                <button
                    onClick={() => setShowCreate((v) => !v)}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
                >
                    + Nueva Empresa B2B
                </button>
            </div>

            {revealedKey && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
                    <p className="text-sm font-bold text-amber-900">
                        API Key generada (copia y guárdala ahora — solo se muestra una vez):
                    </p>
                    <code className="mt-2 block break-all rounded-lg bg-white p-3 font-mono text-xs text-slate-900 border border-amber-200">
                        {revealedKey}
                    </code>
                    <button
                        onClick={() => {
                            navigator.clipboard?.writeText(revealedKey);
                            toast.success("API Key copiada al portapapeles");
                        }}
                        className="mt-3 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                    >
                        Copiar clave
                    </button>
                </div>
            )}

            {showCreate && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Razón Social *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="NIT / Documento *" value={form.document} onChange={(e) => setForm({ ...form, document: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Correo electrónico *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="Teléfono *" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2 text-sm md:col-span-2" placeholder="Dirección de recogida *" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2 text-sm" type="password" placeholder="Contraseña Portal B2B (opcional, mín 8 chars)" value={form.portal_password} onChange={(e) => setForm({ ...form, portal_password: e.target.value })} />
                    <select className="rounded-lg border px-3 py-2 text-sm" value={form.plan_tier} onChange={(e) => setForm({ ...form, plan_tier: e.target.value })}>
                        <option value="standard">Plan Standard</option>
                        <option value="growth">Plan Growth</option>
                        <option value="enterprise">Plan Enterprise</option>
                    </select>
                    <div className="md:col-span-2 flex justify-end gap-2">
                        <button onClick={() => setShowCreate(false)} className="rounded-lg border px-4 py-2 text-xs font-semibold cursor-pointer">Cancelar</button>
                        <button onClick={() => createSender.mutate()} disabled={createSender.isPending} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer">
                            {createSender.isPending ? "Creando..." : "Crear y Emitir API Key"}
                        </button>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">Empresa / NIT</th>
                            <th className="px-4 py-3">API Key</th>
                            <th className="px-4 py-3">Envíos</th>
                            <th className="px-4 py-3">Facturado / Pagado</th>
                            <th className="px-4 py-3">Estado</th>
                            <th className="px-4 py-3 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {isLoading ? (
                            <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Cargando empresas B2B...</td></tr>
                        ) : (
                            senders.map((s) => (
                                <tr key={s.id} className="hover:bg-slate-50">
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-slate-900">{s.name}</p>
                                        <p className="text-xs text-slate-500">{s.document} · {s.email}</p>
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{s.api_key_prefix}••••••</td>
                                    <td className="px-4 py-3 font-medium text-slate-900">{s.total_packages}</td>
                                    <td className="px-4 py-3 text-xs">
                                        <p className="font-semibold text-slate-900">COP ${s.total_billed.toLocaleString("es-CO")}</p>
                                        <p className="text-emerald-700">Pagado: ${s.total_paid.toLocaleString("es-CO")}</p>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.is_active ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"}`}>
                                            {s.is_active ? "Activa" : "Revocada"}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-right space-x-2">
                                        <button onClick={() => rotateKey.mutate(s.id)} className="rounded bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer">
                                            Rotar Key
                                        </button>
                                        <button onClick={() => generateInvoice.mutate(s.id)} className="rounded bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer">
                                            Facturar
                                        </button>
                                        <button onClick={() => toggleStatus.mutate({ id: s.id, is_active: !s.is_active })} className="rounded bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer">
                                            {s.is_active ? "Revocar" : "Activar"}
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Horizonte 4: E-Commerce Connectors */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <h3 className="text-base font-bold text-slate-900">Conectores E-Commerce (Shopify · WooCommerce · VTEX)</h3>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                    <select className="rounded-lg border px-3 py-2 text-sm" value={ecomForm.sender_id} onChange={(e) => setEcomForm({ ...ecomForm, sender_id: e.target.value })}>
                        <option value="">Selecciona remitente...</option>
                        {senders.map((s) => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                    </select>
                    <select className="rounded-lg border px-3 py-2 text-sm" value={ecomForm.platform} onChange={(e) => setEcomForm({ ...ecomForm, platform: e.target.value })}>
                        <option value="shopify">Shopify</option>
                        <option value="woocommerce">WooCommerce</option>
                        <option value="vtex">VTEX</option>
                    </select>
                    <input className="rounded-lg border px-3 py-2 text-sm" placeholder="https://mitienda.com" value={ecomForm.store_url} onChange={(e) => setEcomForm({ ...ecomForm, store_url: e.target.value })} />
                    <button onClick={() => createEcom.mutate()} disabled={!ecomForm.sender_id || !ecomForm.store_url} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40 cursor-pointer">
                        Conectar Tienda
                    </button>
                </div>

                {Array.isArray(ecomData) && ecomData.length > 0 && (
                    <div className="space-y-2 pt-2">
                        {ecomData.map((c: { id: number; sender_name: string; platform: string; store_url: string; webhook_url: string }) => (
                            <div key={c.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                <div>
                                    <span className="font-bold uppercase text-blue-700">{c.platform}</span> ·{" "}
                                    <span className="font-semibold text-slate-900">{c.sender_name}</span> ({c.store_url})
                                </div>
                                <code className="rounded bg-white px-2 py-1 border text-[11px]">{c.webhook_url}</code>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
