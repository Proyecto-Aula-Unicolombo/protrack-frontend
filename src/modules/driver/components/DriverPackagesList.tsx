"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { ROUTES } from "@/modules/shared/constants/routes";

export function DriverPackagesList() {
    const driverId = useAuthStore((s) => s.user?.driver_id);

    const { data: packages = [], isLoading } = useQuery({
        queryKey: ["driver-all-packages", driverId],
        queryFn: async () => {
            const ordersRes = await api.get(`/orders/driver/${driverId}?limit=20`);
            const activeOrders = (ordersRes.data?.items || []).filter(
                (o: { Status: string }) => o.Status !== "cancelado"
            );
            const details = await Promise.all(
                activeOrders.map((o: { ID: number }) => api.get(`/orders/${o.ID}`).then((r) => r.data).catch(() => null))
            );
            const allPkgs: Array<{
                ID: number;
                orderId: number;
                NumPackage: string;
                Status: string;
                AddressPackage?: { destination: string };
                Receiver?: { name: string; last_name: string };
            }> = [];
            for (const d of details) {
                if (!d?.Packages) continue;
                for (const p of d.Packages) {
                    allPkgs.push({ ...p, orderId: d.ID });
                }
            }
            return allPkgs;
        },
        enabled: Boolean(driverId),
    });

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Mis Paquetes en Ruta</h1>
                <p className="text-sm text-slate-600">Paquetes consolidados en tus órdenes asignadas.</p>
            </div>
            {isLoading ? (
                <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
            ) : packages.length === 0 ? (
                <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-500">
                    No tienes paquetes asignados actualmente.
                </div>
            ) : (
                <div className="space-y-3">
                    {packages.map((p) => (
                        <div key={p.ID} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                            <div>
                                <p className="font-bold text-slate-900">{p.NumPackage} <span className="text-xs font-normal text-slate-500">(Orden #{p.orderId})</span></p>
                                <p className="text-xs text-slate-600">{p.Receiver?.name} {p.Receiver?.last_name} · {p.AddressPackage?.destination}</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize">{p.Status}</span>
                                {p.Status !== "entregado" && p.Status !== "cancelado" && (
                                    <Link
                                        href={ROUTES.driver.confirmDelivery(p.ID)}
                                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                                    >
                                        Entregar / Incidente
                                    </Link>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
