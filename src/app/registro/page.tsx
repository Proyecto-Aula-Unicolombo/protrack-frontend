"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import axios from "axios";
import { API_BASE_URL } from "@/lib/apiClient";

export default function RegistroEmpresaPage() {
    const [form, setForm] = useState({
        company_name: "",
        slug: "",
        plan: "starter",
        tax_id: "",
        admin_name: "",
        admin_last_name: "",
        admin_email: "",
        admin_password: "",
        phone: "",
    });
    const [done, setDone] = useState<{ slug: string; trial_ends_at: string } | null>(null);

    const { data: plans = [] } = useQuery({
        queryKey: ["public-plans-signup"],
        queryFn: async () => (await axios.get(`${API_BASE_URL}/public/plans`)).data?.data || [],
    });

    const register = useMutation({
        mutationFn: async () => (await axios.post(`${API_BASE_URL}/onboarding/register`, form)).data,
        onSuccess: (res) => {
            setDone({ slug: res.slug, trial_ends_at: res.trial_ends_at });
            toast.success("Empresa registrada con 14 días de prueba");
        },
        onError: (err: unknown) => {
            const msg = axios.isAxiosError(err) ? err.response?.data?.message : "Error registrando empresa";
            toast.error(msg || "Error registrando empresa");
        },
    });

    if (done) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
                <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-4">
                    <h1 className="text-2xl font-bold text-slate-900">¡Empresa creada!</h1>
                    <p className="text-sm text-slate-600">
                        Tu espacio <strong>{done.slug}</strong> está activo en prueba gratuita hasta el{" "}
                        {new Date(done.trial_ends_at).toLocaleDateString("es-CO")}.
                    </p>
                    <Link href="/login" className="inline-block rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white">
                        Iniciar sesión
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
            <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 p-8 space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Crea tu cuenta de empresa en ProTrack</h1>
                    <p className="text-sm text-slate-500 mt-1">14 días de prueba gratuita · Datos 100% aislados para tu operación logística.</p>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 text-sm">
                    <input className="rounded-lg border px-3 py-2" placeholder="Nombre de la empresa *" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2" placeholder="Identificador único (slug) *" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase() })} />
                    <input className="rounded-lg border px-3 py-2" placeholder="NIT / Tax ID" value={form.tax_id} onChange={(e) => setForm({ ...form, tax_id: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2" placeholder="Teléfono" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    <select className="rounded-lg border px-3 py-2 md:col-span-2" value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })}>
                        {(plans.length ? plans : [{ code: "starter", name: "Starter", monthly_price_cop: 199000 }, { code: "growth", name: "Growth", monthly_price_cop: 499000 }, { code: "enterprise", name: "Enterprise", monthly_price_cop: 1299000 }]).map((p: { code: string; name: string; monthly_price_cop: number }) => (
                            <option key={p.code} value={p.code}>
                                Plan {p.name} — ${Number(p.monthly_price_cop).toLocaleString("es-CO")} COP/mes
                            </option>
                        ))}
                    </select>
                    <input className="rounded-lg border px-3 py-2" placeholder="Tu nombre *" value={form.admin_name} onChange={(e) => setForm({ ...form, admin_name: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2" placeholder="Tu apellido" value={form.admin_last_name} onChange={(e) => setForm({ ...form, admin_last_name: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2" type="email" placeholder="Correo administrador *" value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} />
                    <input className="rounded-lg border px-3 py-2" type="password" placeholder="Contraseña (mín. 8) *" value={form.admin_password} onChange={(e) => setForm({ ...form, admin_password: e.target.value })} />
                </div>
                <div className="flex items-center justify-between gap-4">
                    <Link href="/login" className="text-xs font-semibold text-blue-600 hover:underline">¿Ya tienes cuenta? Inicia sesión</Link>
                    <button
                        onClick={() => register.mutate()}
                        disabled={register.isPending || !form.company_name || !form.slug || !form.admin_email || form.admin_password.length < 8}
                        className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
                    >
                        {register.isPending ? "Creando..." : "Crear empresa"}
                    </button>
                </div>
            </div>
        </div>
    );
}
