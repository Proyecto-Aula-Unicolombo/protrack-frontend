"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/apiClient";
import { ROUTES } from "@/modules/shared/constants/routes";
import { toast } from "sonner";

interface ConfirmDeliveryFormProps {
    packageId: number;
}

export function ConfirmDeliveryForm({ packageId }: ConfirmDeliveryFormProps) {
    const router = useRouter();
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [mode, setMode] = useState<"delivery" | "incident">("delivery");
    const [photoBase64, setPhotoBase64] = useState<string>("");
    const [observation, setObservation] = useState("");
    const [category, setCategory] = useState("recipient_not_home");
    const [hasSigned, setHasSigned] = useState(false);
    const [isDrawing, setIsDrawing] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => setPhotoBase64(String(reader.result || ""));
        reader.readAsDataURL(file);
    };

    const getCoords = (): Promise<{ latitude?: number; longitude?: number }> =>
        new Promise((resolve) => {
            if (!navigator.geolocation) return resolve({});
            navigator.geolocation.getCurrentPosition(
                (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
                () => resolve({}),
                { timeout: 4000 }
            );
        });

    const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const c = canvasRef.current;
        if (!c) return;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        const rect = c.getBoundingClientRect();
        const scaleX = c.width / rect.width;
        const scaleY = c.height / rect.height;
        ctx.beginPath();
        ctx.moveTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
        setIsDrawing(true);
        setHasSigned(true);
    };

    const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!isDrawing || !canvasRef.current) return;
        const c = canvasRef.current;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        const rect = c.getBoundingClientRect();
        const scaleX = c.width / rect.width;
        const scaleY = c.height / rect.height;
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.strokeStyle = "#0f172a";
        ctx.lineTo((e.clientX - rect.left) * scaleX, (e.clientY - rect.top) * scaleY);
        ctx.stroke();
    };

    const clearCanvas = () => {
        const c = canvasRef.current;
        if (!c) return;
        c.getContext("2d")?.clearRect(0, 0, c.width, c.height);
        setHasSigned(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (mode === "delivery" && !photoBase64) {
            toast.error("La fotografía de entrega es obligatoria (RN-30)");
            return;
        }
        if (mode === "incident" && !observation.trim()) {
            toast.error("Describe el incidente antes de enviarlo (RN-32)");
            return;
        }

        setSubmitting(true);
        try {
            const coords = await getCoords();
            if (mode === "delivery") {
                const signature = hasSigned && canvasRef.current ? canvasRef.current.toDataURL("image/png") : null;
                await api.post("/delivery/report", {
                    package_id: packageId,
                    photo_delivery: photoBase64,
                    signature_received: signature,
                    observation: observation.trim() || null,
                    ...coords,
                });
                toast.success("Entrega confirmada y comprobante POD enviado");
            } else {
                await api.post("/delivery/incident", {
                    package_id: packageId,
                    category,
                    reason_cancellation: category,
                    observation: observation.trim(),
                    photo_evidence: photoBase64 || null,
                    ...coords,
                });
                toast.success("Incidente reportado al centro de control");
            }
            router.push(ROUTES.driver.orders);
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || "Error registrando operación";
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={() => setMode("delivery")}
                    className={`flex-1 rounded-xl py-2.5 text-sm font-semibold cursor-pointer ${
                        mode === "delivery" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"
                    }`}
                >
                    Confirmar Entrega (POD)
                </button>
                <button
                    type="button"
                    onClick={() => setMode("incident")}
                    className={`flex-1 rounded-xl py-2.5 text-sm font-semibold cursor-pointer ${
                        mode === "incident" ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-700"
                    }`}
                >
                    Reportar Incidente
                </button>
            </div>

            {mode === "incident" && (
                <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Categoría de Incidente</label>
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    >
                        <option value="recipient_not_home">Destinatario ausente</option>
                        <option value="wrong_address">Dirección incorrecta</option>
                        <option value="damaged_package">Paquete dañado</option>
                        <option value="traffic">Congestión / Tráfico</option>
                        <option value="breakdown">Falla vehicular</option>
                        <option value="road_hazard">Riesgo vial</option>
                        <option value="other">Otro</option>
                    </select>
                </div>
            )}

            <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fotografía {mode === "delivery" ? "(Obligatoria · RN-30)" : "(Opcional)"}
                </label>
                <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-blue-700"
                />
                {photoBase64 && (
                    <img src={photoBase64} alt="Previsualización" className="mt-3 max-h-56 rounded-xl border object-contain" />
                )}
            </div>

            {mode === "delivery" && (
                <div>
                    <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-semibold text-slate-700">Firma Digital del Destinatario (Opcional)</label>
                        <button type="button" onClick={clearCanvas} className="text-xs text-blue-600 hover:underline cursor-pointer">
                            Limpiar firma
                        </button>
                    </div>
                    <canvas
                        ref={canvasRef}
                        width={600}
                        height={160}
                        onPointerDown={startDraw}
                        onPointerMove={moveDraw}
                        onPointerUp={() => setIsDrawing(false)}
                        onPointerLeave={() => setIsDrawing(false)}
                        className="w-full h-40 rounded-xl border border-slate-300 bg-slate-50 touch-none cursor-crosshair"
                    />
                </div>
            )}

            <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {mode === "delivery" ? "Observaciones de Entrega" : "Descripción del Incidente *"}
                </label>
                <textarea
                    rows={3}
                    value={observation}
                    onChange={(e) => setObservation(e.target.value)}
                    placeholder={mode === "delivery" ? "Ej: Recibido en portería..." : "Detalla la novedad ocurrida..."}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
            </div>

            <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
                {submitting ? "Enviando..." : mode === "delivery" ? "Confirmar Entrega con Evidencia" : "Enviar Reporte de Incidente"}
            </button>
        </form>
    );
}
