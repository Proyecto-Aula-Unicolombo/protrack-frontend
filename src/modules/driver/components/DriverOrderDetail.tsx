"use client";

import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/apiClient";
import { ROUTES } from "@/modules/shared/constants/routes";
import { toast } from "sonner";

interface DriverOrderDetailProps {
    orderId: number;
}

export function DriverOrderDetail({ orderId }: DriverOrderDetailProps) {
    const qc = useQueryClient();

    const { data: order, isLoading, isError } = useQuery({
        queryKey: ["driver-order-detail", orderId],
        queryFn: async () => (await api.get(`/orders/${orderId}`)).data,
        enabled: orderId > 0,
    });

    const statusMutation = useMutation({
        mutationFn: async (status: string) => api.put(`/orders/${orderId}/status`, { status }),
        onSuccess: () => {
            toast.success("Estado de orden actualizado");
            qc.invalidateQueries({ queryKey: ["driver-order-detail", orderId] });
        },
        onError: () => toast.error("Transición de estado no permitida"),
    });

    if (isLoading) return <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />;
    if (isError || !order) {
        return <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">Orden no encontrada o sin acceso.</div>;
    }

    const packages = order.Packages || [];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <Link href={ROUTES.driver.orders} className="text-xs font-semibold text-blue-600 hover:underline">
                        ← Volver a mis órdenes
                    </Link>
                    <h1 className="mt-1 text-2xl font-bold text-slate-900">Orden #{order.ID}</h1>
                    <p className="text-sm text-slate-600">
                        Servicio: {order.TypeService} · Estado: <strong className="capitalize">{order.Status}</strong>
                    </p>
                </div>
                <div className="flex gap-2">
                    {order.Status === "asignada" && (
                        <button
                            onClick={() => statusMutation.mutate("en camino")}
                            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                        >
                            Iniciar Ruta
                        </button>
                    )}
                    <Link
                        href={ROUTES.driver.tracking}
                        className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                    >
                        GPS en Vivo
                    </Link>
                </div>
            </div>

            {order.Vehicle && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
                    <strong>Vehículo asignado:</strong> {order.Vehicle.Brand} {order.Vehicle.Model} · Placa{" "}
                    <span className="font-mono font-bold">{order.Vehicle.Plate}</span> ({order.Vehicle.VehicleType})
                </div>
            )}

            <div className="space-y-3">
                <h2 className="text-base font-bold text-slate-900">Paquetes de esta Orden ({packages.length})</h2>
                {packages.map((p: {
                    ID: number;
                    NumPackage: string;
                    Status: string;
                    AddressPackage?: { origin: string; destination: string; delivery_instructions?: string };
                    Receiver?: { name: string; last_name: string; phone_number: string };
                }) => (
                    <div key={p.ID} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">{p.NumPackage}</span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                                {p.Status}
                            </span>
                        </div>
                        <p className="text-xs text-slate-600">
                            <strong>Destinatario:</strong> {p.Receiver?.name} {p.Receiver?.last_name}{" "}
                            {p.Receiver?.phone_number && (
                                <a href={`tel:${p.Receiver.phone_number}`} className="ml-2 text-blue-600 underline">
                                    Llamar ({p.Receiver.phone_number})
                                </a>
                            )}
                        </p>
                        <p className="text-xs text-slate-700"><strong>Origen:</strong> {p.AddressPackage?.origin}</p>
                        <p className="text-xs text-slate-900"><strong>Destino:</strong> {p.AddressPackage?.destination}</p>
                        {p.AddressPackage?.delivery_instructions && (
                            <p className="text-xs text-amber-800 bg-amber-50 rounded-lg p-2">
                                Instrucciones: {p.AddressPackage.delivery_instructions}
                            </p>
                        )}
                        <div className="flex flex-wrap gap-2 pt-2">
                            {p.Status !== "entregado" && p.Status !== "cancelado" && (
                                <Link
                                    href={ROUTES.driver.confirmDelivery(p.ID)}
                                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                >
                                    Confirmar Entrega (POD) / Incidente
                                </Link>
                            )}
                            {p.AddressPackage?.destination && (
                                <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.AddressPackage.destination)}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
                                >
                                    Abrir en Mapa →
                                </a>
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
