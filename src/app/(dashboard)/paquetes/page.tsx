"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { ROUTES } from "@/modules/shared/constants/routes";
import { PageHeader } from "@/modules/dashboard/components/PageHeader";
import { toast } from "sonner";

interface PackageItem {
    ID: number;
    NumPackage: string;
    Status: string;
    TypePackage?: string;
    Weight?: number;
    IsFragile?: boolean;
    AddressPackage?: { origin: string; destination: string };
    ComercialInformation?: { cost_sending: number; is_paid: boolean };
    Receiver?: { name: string; last_name: string };
    Sender?: { name: string };
}

export default function PackagesDirectoryPage() {
    const qc = useQueryClient();
    const [page, setPage] = useState(1);

    const { data, isLoading } = useQuery({
        queryKey: ["all-packages", page],
        queryFn: async () => {
            const res = await api.get(`/packages?page=${page}&limit=15`);
            return res.data;
        },
    });

    const togglePayMutation = useMutation({
        mutationFn: async ({ id, isPaid }: { id: number; isPaid: boolean }) => {
            await api.patch(`/packages/${id}/payment`, { is_paid: !isPaid });
        },
        onSuccess: () => {
            toast.success("Estado de recaudo actualizado");
            qc.invalidateQueries({ queryKey: ["all-packages"] });
        },
        onError: () => toast.error("No se pudo actualizar el pago"),
    });

    const items: PackageItem[] = data?.items || [];
    const totalPages: number = data?.total_pages || 1;

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Gestión de Paquetes"
                title="Directorio Global de Paquetes y Recaudo"
                description="Consulta todos los paquetes recibidos vía API B2B / E-Commerce, su estado en tiempo real y conciliación de fletes."
            />

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-500">
                        <tr>
                            <th className="px-4 py-3">Guía</th>
                            <th className="px-4 py-3">Remitente / Destinatario</th>
                            <th className="px-4 py-3">Destino</th>
                            <th className="px-4 py-3">Estado</th>
                            <th className="px-4 py-3">Flete COP</th>
                            <th className="px-4 py-3 text-right">Acciones</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {isLoading ? (
                            <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">Cargando paquetes...</td></tr>
                        ) : items.length === 0 ? (
                            <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">No hay paquetes registrados</td></tr>
                        ) : (
                            items.map((p) => (
                                <tr key={p.ID} className="hover:bg-slate-50">
                                    <td className="px-4 py-3 font-semibold text-slate-900">
                                        {p.NumPackage}
                                        {p.IsFragile && (
                                            <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                                FRÁGIL
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="text-slate-800 font-medium">{p.Sender?.name || "Remitente"}</p>
                                        <p className="text-xs text-slate-500">
                                            Para: {p.Receiver ? `${p.Receiver.name} ${p.Receiver.last_name}` : "-"}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3 max-w-xs truncate text-slate-600">
                                        {p.AddressPackage?.destination || "-"}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                                            {p.Status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <p className="font-semibold text-slate-900">
                                            ${(p.ComercialInformation?.cost_sending ?? 0).toLocaleString("es-CO")}
                                        </p>
                                        <button
                                            onClick={() =>
                                                togglePayMutation.mutate({
                                                    id: p.ID,
                                                    isPaid: Boolean(p.ComercialInformation?.is_paid),
                                                })
                                            }
                                            className={`mt-0.5 rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                                                p.ComercialInformation?.is_paid
                                                    ? "bg-emerald-100 text-emerald-800"
                                                    : "bg-amber-100 text-amber-800"
                                            }`}
                                        >
                                            {p.ComercialInformation?.is_paid ? "Pagado" : "Por cobrar"}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3 text-right space-x-3">
                                        <Link
                                            href={ROUTES.dashboard.packageDetail(p.ID)}
                                            className="text-xs font-semibold text-blue-600 hover:underline"
                                        >
                                            Ver detalle POD
                                        </Link>
                                        <Link
                                            href={ROUTES.client.orderTracking(p.NumPackage)}
                                            className="text-xs font-semibold text-slate-600 hover:underline"
                                        >
                                            Rastreo público
                                        </Link>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {totalPages > 1 && (
                <div className="flex items-center justify-end gap-2">
                    <button
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                        Anterior
                    </button>
                    <span className="text-xs text-slate-600">Página {page} de {totalPages}</span>
                    <button
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                        Siguiente
                    </button>
                </div>
            )}
        </div>
    );
}
