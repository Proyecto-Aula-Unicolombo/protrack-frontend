"use client";

import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { ROUTES } from "@/modules/shared/constants/routes";
import { toast } from "sonner";

interface DriverOrder {
    ID: number;
    Status: string;
    TypeService: string;
    Observation?: string;
    CreateAt: string;
}

export function DriverOrdersList() {
    const user = useAuthStore((s) => s.user);
    const qc = useQueryClient();
    const driverId = user?.driver_id;

    const { data, isLoading, isError } = useQuery({
        queryKey: ["driver-orders", driverId],
        queryFn: async () => {
            const res = await api.get(`/orders/driver/${driverId}?limit=50`);
            return res.data;
        },
        enabled: Boolean(driverId),
    });

    const startRouteMutation = useMutation({
        mutationFn: async (orderId: number) => {
            await api.put(`/orders/${orderId}/status`, { status: "en camino" });
        },
        onSuccess: () => {
            toast.success("Ruta iniciada — estado actualizado a En Camino");
            qc.invalidateQueries({ queryKey: ["driver-orders", driverId] });
        },
        onError: () => toast.error("No se pudo iniciar la ruta"),
    });

    if (!driverId) {
        return (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
                Tu usuario no tiene un perfil de conductor vinculado. Contacta al coordinador.
            </div>
        );
    }

    const orders: DriverOrder[] = (data?.items || []).filter(
        (o: DriverOrder) => o.Status !== "entregado" && o.Status !== "cancelado"
    );

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">Mis Órdenes Asignadas</h1>
                <p className="text-sm text-slate-600">Respaldo web conectado en vivo con ProTrack Backend.</p>
            </div>

            {isLoading ? (
                <div className="h-32 animate-pulse rounded-2xl bg-slate-200" />
            ) : isError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    Error cargando tus órdenes asignadas.
                </div>
            ) : orders.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                    No tienes órdenes activas asignadas en este momento.
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {orders.map((order) => (
                        <div key={order.ID} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-lg font-bold text-slate-900">Orden #{order.ID}</span>
                                <span className="rounded-full bg-blue-100 px-3 py-0.5 text-xs font-semibold capitalize text-blue-800">
                                    {order.Status}
                                </span>
                            </div>
                            <p className="text-xs text-slate-600">Servicio: <strong>{order.TypeService}</strong></p>
                            {order.Observation && <p className="text-xs text-slate-500">{order.Observation}</p>}
                            <div className="flex flex-wrap gap-2 pt-2">
                                <Link
                                    href={ROUTES.driver.orderDetail(order.ID)}
                                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                                >
                                    Ver paquetes y ruta
                                </Link>
                                {order.Status === "asignada" && (
                                    <button
                                        onClick={() => startRouteMutation.mutate(order.ID)}
                                        disabled={startRouteMutation.isPending}
                                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                                    >
                                        Iniciar Ruta
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
