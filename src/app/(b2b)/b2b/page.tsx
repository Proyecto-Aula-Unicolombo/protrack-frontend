"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { useAuthQuery } from "@/modules/auth/login/hooks/useAuthQuery";
import { ROUTES } from "@/modules/shared/constants/routes";
import { toast } from "sonner";

export default function B2BSelfServicePortalPage() {
    const qc = useQueryClient();
    const { logout } = useAuthQuery();
    const [newKey, setNewKey] = useState<string | null>(null);

    const { data: profile } = useQuery({
        queryKey: ["b2b-me"],
        queryFn: async () => (await api.get("/b2b/me")).data?.data,
    });
    const { data: analytics } = useQuery({
        queryKey: ["b2b-analytics"],
        queryFn: async () => (await api.get("/b2b/analytics")).data?.data,
    });
    const { data: invoices = [] } = useQuery({
        queryKey: ["b2b-invoices"],
        queryFn: async () => (await api.get("/invoices")).data?.data || [],
    });
    const { data: packagesRes } = useQuery({
        queryKey: ["b2b-packages"],
        queryFn: async () => (await api.get("/packages?limit=25")).data,
    });

    const rotateOwnKey = useMutation({
        mutationFn: async () => (await api.post("/b2b/rotate-key")).data,
        onSuccess: (res) => {
            setNewKey(res.api_key);
            qc.invalidateQueries({ queryKey: ["b2b-me"] });
            toast.success("Tu API Key ha sido rotada");
        },
    });

    const packages = packagesRes?.items || [];

    return (
        <div className="mx-auto max-w-6xl p-6 space-y-8">
            <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 p-6 text-white">
                <div className="flex items-center gap-4">
                    <Image
                        src="/brand/protrack-signal-isotipo-dark-transparent.png"
                        alt="ProTrack"
                        width={44}
                        height={48}
                        className="h-11 w-auto shrink-0 object-contain"
                        priority
                    />
                    <div>
                        <p className="text-xs uppercase tracking-widest text-blue-300">Portal de Autogestión B2B — ProTrack</p>
                        <h1 className="mt-1 text-2xl font-bold">{profile?.name || "Empresa Remitente"}</h1>
                        <p className="text-xs text-slate-300">{profile?.document} · {profile?.email}</p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button onClick={() => rotateOwnKey.mutate()} className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer">
                        Rotar Mi API Key
                    </button>
                    <button onClick={logout} className="rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer">
                        Cerrar sesión
                    </button>
                </div>
            </header>

            {newKey && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
                    <p className="text-xs font-bold text-amber-900">Nueva X-API-Key (guárdala ahora, no se volverá a mostrar):</p>
                    <code className="mt-1 block break-all rounded bg-white p-2 font-mono text-xs">{newKey}</code>
                </div>
            )}

            {analytics && (
                <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                    <div className="rounded-2xl border bg-white p-4">
                        <p className="text-xs text-slate-500">Cumplimiento SLA</p>
                        <p className="mt-1 text-2xl font-bold text-emerald-600">{Number(analytics.sla_compliance_pct || 0).toFixed(1)}%</p>
                    </div>
                    <div className="rounded-2xl border bg-white p-4">
                        <p className="text-xs text-slate-500">Entregados / Total</p>
                        <p className="mt-1 text-2xl font-bold text-slate-900">{analytics.delivered_packages} / {analytics.total_packages}</p>
                    </div>
                    <div className="rounded-2xl border bg-white p-4">
                        <p className="text-xs text-slate-500">Facturado COP</p>
                        <p className="mt-1 text-xl font-bold text-slate-900">${Number(analytics.total_billed_cop || 0).toLocaleString("es-CO")}</p>
                    </div>
                    <div className="rounded-2xl border bg-white p-4">
                        <p className="text-xs text-slate-500">Saldo Pendiente</p>
                        <p className="mt-1 text-xl font-bold text-amber-600">${Number(analytics.balance_due_cop || 0).toLocaleString("es-CO")}</p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="rounded-2xl border bg-white p-6 lg:col-span-7 space-y-3">
                    <h2 className="font-bold text-slate-900">Mis Envíos Recientes</h2>
                    {packages.map((p: { ID: number; NumPackage: string; Status: string; AddressPackage?: { destination: string } }) => (
                        <div key={p.ID} className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-sm">
                            <div>
                                <p className="font-semibold text-slate-900">{p.NumPackage}</p>
                                <p className="text-xs text-slate-500">{p.AddressPackage?.destination}</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-blue-700">{p.Status}</span>
                                <Link href={ROUTES.client.orderTracking(p.NumPackage)} className="text-xs font-semibold text-blue-600 hover:underline">
                                    Rastrear →
                                </Link>
                            </div>
                        </div>
                    ))}
                </section>

                <section className="rounded-2xl border bg-white p-6 lg:col-span-5 space-y-3">
                    <h2 className="font-bold text-slate-900">Facturas Consolidadas</h2>
                    {invoices.length === 0 ? (
                        <p className="text-xs text-slate-500">No tienes facturas emitidas aún.</p>
                    ) : (
                        invoices.map((inv: { id: number; invoice_number: string; total_amount: number; status: string; checkout_url?: string }) => (
                            <div key={inv.id} className="rounded-xl border border-slate-100 p-3 text-xs space-y-1">
                                <div className="flex justify-between font-semibold">
                                    <span>{inv.invoice_number}</span>
                                    <span className="uppercase">{inv.status}</span>
                                </div>
                                <p className="text-slate-600">Total: COP ${Number(inv.total_amount).toLocaleString("es-CO")}</p>
                                {inv.status !== "paid" && inv.checkout_url && (
                                    <a href={inv.checkout_url} target="_blank" rel="noreferrer" className="inline-block text-blue-600 font-semibold hover:underline">
                                        Pagar factura →
                                    </a>
                                )}
                            </div>
                        ))
                    )}
                </section>
            </div>
        </div>
    );
}
