"use client";

import { useState } from "react";
import Link from "next/link";
import axios from "axios";
import { toast } from "sonner";
import { API_BASE_URL } from "@/lib/apiClient";

export default function RecuperarPasswordPage() {
    const [email, setEmail] = useState("");
    const [sent, setSent] = useState(false);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await axios.post(`${API_BASE_URL}/auth/forgot-password`, { email });
            setSent(true);
            toast.success("Revisa tu correo para restablecer la contraseña");
        } catch {
            toast.error("No se pudo procesar la solicitud");
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
            <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 space-y-4">
                <h1 className="text-xl font-bold text-slate-900">Recuperar contraseña</h1>
                {sent ? (
                    <p className="text-sm text-emerald-700">Si el correo existe en nuestra plataforma, te enviamos un enlace válido por 1 hora.</p>
                ) : (
                    <>
                        <p className="text-sm text-slate-500">Ingresa tu correo y te enviaremos instrucciones.</p>
                        <input type="email" required className="w-full rounded-lg border px-3 py-2 text-sm" placeholder="tu@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} />
                        <button type="submit" className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white cursor-pointer">
                            Enviar enlace
                        </button>
                    </>
                )}
                <Link href="/login" className="block text-center text-xs font-semibold text-blue-600 hover:underline">Volver al login</Link>
            </form>
        </div>
    );
}
