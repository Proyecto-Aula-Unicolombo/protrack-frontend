"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { ROUTES } from "@/modules/shared/constants/routes";

export function DriverOrderHistory() {
    const driverId = useAuthStore((s) => s.user?.driver_id);

    const { data, isLoading } = useQuery({
        queryKey: ["driver-orders-history", driverId],
        queryFn: async () => (await api.get(`/orders/driver/${driverId}?limit=50`)).data,
        enabled: Boolean(driverId),
    });

    const completed = (data?.items || []).filter(
        (o: { Status: string }) => o.Status === "entregado" || o.Status === "cancelado"
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Historial de Entregas</h1>
                <p className="text-sm text-slate-600">Órdenes finalizadas y cerradas.</p>
            </div>
            {isLoading ? (
                <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
            ) : completed.length === 0 ? (
                <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-500">
                    Aún no tienes órdenes completadas.
                </div>
            ) : (
                <div className="space-y-3">
                    {completed.map((o: { ID: number; Status: string; TypeService: string; CreateAt: string }) => (
                        <div key={o.ID} className="flex items-center justify-between rounded-2xl border bg-white p-4">
                            <div>
                                <p className="font-bold text-slate-900">Orden #{o.ID}</p>
                                <p className="text-xs text-slate-500">
                                    {o.TypeService} · {new Date(o.CreateAt).toLocaleDateString("es-CO")}
                                </p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold capitalize text-emerald-800">
                                    {o.Status}
                                </span>
                                <Link href={ROUTES.driver.orderDetail(o.ID)} className="text-xs font-semibold text-blue-600 hover:underline">
                                    Detalle →
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
