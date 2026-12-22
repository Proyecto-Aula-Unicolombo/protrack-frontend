import { api } from '@/lib/apiClient';
import { Vehicle } from '@/types/domain';
import { CreateVehicleDTO, UpdateVehicleDTO, VehicleListAPIResponse, VehicleLListUnassignedAPIResponse } from '@/types/vehicles';

export interface VehicleListParams {
  page: number;
  limit: number;
  plate_brand_or_model?: string;
  vehicle_type?: string;
}


const normalizeVehicle = (v: Record<string, unknown>) => ({
  ID: Number(v.ID ?? v.id ?? 0),
  Plate: String(v.Plate ?? v.plate ?? ''),
  Brand: String(v.Brand ?? v.brand ?? ''),
  Model: String(v.Model ?? v.model ?? ''),
  Color: String(v.Color ?? v.color ?? ''),
  VehicleType: String(v.VehicleType ?? v.vehicle_type ?? ''),
  DriverName: (v.DriverName ?? v.driver_name ?? undefined) as string | undefined,
  DriverLastName: (v.DriverLastName ?? v.driver_last_name ?? undefined) as string | undefined,
});

export const vehiclesRepository = {
  list: async (params?: VehicleListParams): Promise<VehicleListAPIResponse> => {
    const queryParams = new URLSearchParams({
      limit: params?.limit.toString() || "10",
      page: params?.page.toString() || "1",
    });

    if (params?.plate_brand_or_model && params.plate_brand_or_model.trim()) {
      queryParams.append("plate_brand_or_model", params.plate_brand_or_model.trim());
    }

    if (params?.vehicle_type && params.vehicle_type !== "all") {
      queryParams.append("vehicle_type", params.vehicle_type);
    }
    const res = await api.get(`/vehicles?${queryParams.toString()}`);
    const data = res.data || {};
    const items = Array.isArray(data.items)
      ? data.items.map((v: Record<string, unknown>) => normalizeVehicle(v))
      : [];
    return { ...data, items };
  },

  listUnassigned: async (): Promise<VehicleLListUnassignedAPIResponse[]> => {
    const res = await api.get('/vehicles/unassigned');
    const rows = Array.isArray(res.data) ? res.data : [];
    return rows.map((v: Record<string, unknown>) => normalizeVehicle(v));
  },

  get: async (id: string): Promise<Vehicle> => {
    const res = await api.get(`/vehicles/${id}`);
    return (res.data ? normalizeVehicle(res.data) : res.data) as unknown as Vehicle;
  },
  create: async (payload: CreateVehicleDTO): Promise<Vehicle> => {
    const res = await api.post('/vehicles', payload);
    return res.data;
  },
  update: async (id: string, payload: UpdateVehicleDTO): Promise<Vehicle> => {
    const res = await api.put(`/vehicles/${id}`, payload);
    return res.data;
  },
  remove: async (id: string): Promise<void> => {
    await api.delete(`/vehicles/${id}`);
  },
};