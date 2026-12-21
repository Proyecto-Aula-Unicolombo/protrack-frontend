"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import axios from "axios";
import { toast } from "sonner";
import { API_BASE_URL } from "@/lib/apiClient";

function ResetForm() {
    const params = useSearchParams();
    const router = useRouter();
    const [token, setToken] = useState(params.get("token") || "");
    const [newPassword, setNewPassword] = useState("");

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await axios.post(`${API_BASE_URL}/auth/reset-password`, { token, new_password: newPassword });
            toast.success("Contraseña actualizada");
            router.push("/login");
        } catch {
            toast.error("Token inválido o expirado");
        }
    };

    return (
        <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Nueva contraseña</h1>
            <input required className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="Token" value={token} onChange={(e) => setToken(e.target.value)} />
            <input required minLength={8} type="password" className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="Nueva contraseña (mín. 8)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            <button type="submit" className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white cursor-pointer">
                Guardar nueva contraseña
            </button>
        </form>
    );
}

export default function ResetPasswordPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
            <Suspense fallback={<p className="text-sm text-slate-500">Cargando...</p>}>
                <ResetForm />
            </Suspense>
        </div>
    );
}
