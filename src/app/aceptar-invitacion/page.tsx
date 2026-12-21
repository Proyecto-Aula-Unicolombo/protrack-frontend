"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";
import { API_BASE_URL } from "@/lib/apiClient";

function AcceptInviteForm() {
    const params = useSearchParams();
    const router = useRouter();
    const [form, setForm] = useState({
        token: params.get("token") || "",
        name: "",
        last_name: "",
        password: "",
        phone_number: "",
        num_licence: "",
    });

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await axios.post(`${API_BASE_URL}/invitations/accept`, form);
            toast.success("Invitación aceptada. Inicia sesión.");
            router.push("/login");
        } catch {
            toast.error("Invitación inválida o expirada");
        }
    };

    return (
        <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 space-y-3">
            <h1 className="text-xl font-bold text-slate-900">Aceptar invitación</h1>
            <input required className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="Token de invitación" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} />
            <input required className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="Nombre *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="Apellido" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
            <input required minLength={8} type="password" className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="Contraseña (mín. 8) *" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="submit" className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white cursor-pointer">
                Activar cuenta
            </button>
        </form>
    );
}

export default function AceptarInvitacionPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
            <Suspense fallback={<p className="text-sm text-slate-500">Cargando...</p>}>
                <AcceptInviteForm />
            </Suspense>
        </div>
    );
}
