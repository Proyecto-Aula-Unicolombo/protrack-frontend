"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/modules/shared/ui/Button";
import { Input } from "@/modules/shared/ui/Input";
import { Select } from "@/modules/shared/ui/Select";
import { FormField } from "@/modules/shared/ui/FormField";
import { createVehicleSchema, createVehicleDefaultValues, vehicleTypes, type CreateVehicleSchema } from "../schemas/createVehicle.schema";
import { useVehicleQueryStore } from "../hooks/useVehicleQueryStore";
import { ROUTES } from "@/modules/shared/constants/routes";

interface VehicleEditable {
    ID: number;
    Plate: string;
    Brand: string;
    Model: string;
    Color: string;
    VehicleType: string;
}

interface VehicleFormProps {
    vehicle?: VehicleEditable;
    mode: "create" | "edit";
}

export function VehicleForm({ vehicle, mode }: VehicleFormProps) {
    const router = useRouter();
    const { createVehicleAsync, isCreating, updateVehicleAsync, isUpdating } = useVehicleQueryStore();

    const isEditMode = mode === "edit";
    const isBusy = isCreating || isUpdating;

    const getDefaultValues = (): CreateVehicleSchema => {
        if (isEditMode && vehicle) {
            return {
                plate: vehicle.Plate,
                brand: vehicle.Brand,
                model: vehicle.Model,
                color: vehicle.Color,
                vehicleType: vehicle.VehicleType,
            };
        }
        return createVehicleDefaultValues;
    };

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
    } = useForm<CreateVehicleSchema>({
        resolver: zodResolver(createVehicleSchema),
        defaultValues: getDefaultValues(),
    });

    const onSubmit = async (data: CreateVehicleSchema) => {
        try {
            if (isEditMode && vehicle) {
                await updateVehicleAsync({ id: vehicle.ID, data });
                toast.success("Vehículo actualizado correctamente");
            } else {
                await createVehicleAsync(data);
                toast.success("Vehículo registrado correctamente");
            }
            reset();
            router.push(ROUTES.dashboard.vehicles);
        } catch (error: unknown) {
            const msg =
                (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                `No se pudo ${isEditMode ? "actualizar" : "crear"} el vehículo`;
            toast.error(msg);
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-slate-900">Información del Vehículo</h3>

                    <FormField label="Placa *" htmlFor="plate" error={errors.plate?.message}>
                        <Input id="plate" type="text" {...register("plate")} isInvalid={!!errors.plate} placeholder="KTR-101" />
                    </FormField>

                    <FormField label="Marca *" htmlFor="brand" error={errors.brand?.message}>
                        <Input id="brand" type="text" {...register("brand")} isInvalid={!!errors.brand} placeholder="Chevrolet, Renault, Yamaha..." />
                    </FormField>

                    <FormField label="Modelo *" htmlFor="model" error={errors.model?.message}>
                        <Input id="model" type="text" {...register("model")} isInvalid={!!errors.model} placeholder="NHR Reward, Kangoo..." />
                    </FormField>
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-slate-900">Características</h3>

                    <FormField label="Color *" htmlFor="color" error={errors.color?.message}>
                        <Input id="color" type="text" {...register("color")} isInvalid={!!errors.color} placeholder="Blanco, Gris, Azul..." />
                    </FormField>

                    <FormField label="Tipo de Vehículo *" htmlFor="vehicleType" error={errors.vehicleType?.message}>
                        <Select id="vehicleType" {...register("vehicleType")} isInvalid={!!errors.vehicleType}>
                            <option value="">Selecciona un tipo</option>
                            {vehicleTypes.map((type) => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </Select>
                    </FormField>
                </div>
            </div>

            <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-200">
                <Button type="button" variant="ghost" onClick={() => router.push(ROUTES.dashboard.vehicles)} disabled={isBusy}>
                    Cancelar
                </Button>
                <Button type="submit" variant="secondary" disabled={isBusy} className="min-w-[140px]">
                    {isBusy ? (isEditMode ? "Actualizando..." : "Creando...") : isEditMode ? "Actualizar Vehículo" : "Crear Vehículo"}
                </Button>
            </div>
        </form>
    );
}

export function CreateVehicleForm() {
    return <VehicleForm mode="create" />;
}
