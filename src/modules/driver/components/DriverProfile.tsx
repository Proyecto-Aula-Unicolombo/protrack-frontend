"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { toast } from "sonner";

export function DriverProfile() {
    const { user, updateUser } = useAuthStore();
    const [form, setForm] = useState({
        name: user?.name || "",
        last_name: user?.last_name || "",
        email: user?.email || "",
        phone_number: "",
        num_licence: "",
        password: "",
    });

    const { data } = useQuery({
        queryKey: ["auth-me"],
        queryFn: async () => (await api.get("/auth/me")).data,
    });

    useEffect(() => {
        if (data?.user) {
            setForm((prev) => ({
                ...prev,
                name: data.user.name || "",
                last_name: data.user.last_name || "",
                email: data.user.email || "",
                phone_number: data.phone_number || "",
                num_licence: data.num_licence || "",
            }));
        }
    }, [data]);

    const saveMutation = useMutation({
        mutationFn: async () => {
            if (!user?.id) return;
            await api.put(`/users/${user.id}`, {
                name: form.name,
                last_name: form.last_name,
                email: form.email,
                phone_number: form.phone_number,
                num_licence: form.num_licence,
                password: form.password || undefined,
            });
        },
        onSuccess: () => {
            updateUser({ name: form.name, last_name: form.last_name, email: form.email });
            setForm((p) => ({ ...p, password: "" }));
            toast.success("Perfil actualizado correctamente");
        },
        onError: () => toast.error("No se pudo actualizar el perfil"),
    });

    return (
        <div className="max-w-xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
            <div>
                <h1 className="text-xl font-bold text-slate-900">Mi Perfil de Conductor (CU03 / CU04)</h1>
                <p className="text-xs text-slate-500">Actualiza tus datos de contacto o contraseña de forma segura.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre</label>
                    <input className="w-full rounded-lg border px-3 py-2 text-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Apellido</label>
                    <input className="w-full rounded-lg border px-3 py-2 text-sm" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Correo electrónico</label>
                    <input className="w-full rounded-lg border px-3 py-2 text-sm" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Teléfono</label>
                    <input className="w-full rounded-lg border px-3 py-2 text-sm" value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Licencia</label>
                    <input className="w-full rounded-lg border px-3 py-2 text-sm" value={form.num_licence} onChange={(e) => setForm({ ...form, num_licence: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Nueva contraseña (opcional, mín. 8 caracteres)</label>
                    <input type="password" className="w-full rounded-lg border px-3 py-2 text-sm" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </div>
            </div>
            <button
                onClick={() => saveMutation.mutate()}
                disabled={saveMutation.isPending}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
                {saveMutation.isPending ? "Guardando..." : "Guardar cambios"}
            </button>
        </div>
    );
}
