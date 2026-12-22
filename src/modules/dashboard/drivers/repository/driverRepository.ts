import { api } from '@/lib/apiClient';
import { Driver } from '@/types/domain';
import type { DriverListAPIResponse, CreateDriverDTO , DriverUnassignedAPIResponse} from '@/types/drivers';

export interface DriverListParams {
  page: number;
  limit: number;
  name_or_lastname?: string;
  role?: string;
}


const normalizeDriver = (d: Record<string, unknown>) => ({
  ID: Number(d.ID ?? d.id ?? 0),
  Name: String(d.Name ?? d.name ?? ''),
  LastName: String(d.LastName ?? d.last_name ?? ''),
  Email: String(d.Email ?? d.email ?? ''),
  PhoneNumber: String(d.PhoneNumber ?? d.phone_number ?? ''),
  NumLicence: String(d.NumLicence ?? d.num_licence ?? d.License ?? d.license ?? ''),
  License: String(d.License ?? d.num_licence ?? d.NumLicence ?? d.license ?? ''),
  NumOrder: d.NumOrder !== undefined ? Number(d.NumOrder) : d.num_order !== undefined ? Number(d.num_order) : undefined,
  IsActive: Boolean(d.IsActive ?? d.is_active ?? true),
  OrderStatus: (d.OrderStatus ?? d.order_status) as string | undefined,
});

export const driversRepository = {
  list: async (params?: DriverListParams): Promise<DriverListAPIResponse> => {
    const queryParams = new URLSearchParams({
      limit: params?.limit.toString() || "10",
      page: params?.page.toString() || "1",
    });

    if (params?.name_or_lastname && params.name_or_lastname.trim()) {
      queryParams.append("name_or_lastname", params.name_or_lastname.trim());
    }

    const res = await api.get(`/drivers/?${queryParams.toString()}`);
    const data = res.data || {};
    const items = Array.isArray(data.items)
      ? data.items.map((d: Record<string, unknown>) => normalizeDriver(d))
      : [];
    return { ...data, items };
  },

  listUnassigned: async (): Promise<DriverUnassignedAPIResponse[]> => {
    const res = await api.get('/drivers/unassigned');
    const rows = Array.isArray(res.data) ? res.data : [];
    return rows.map((d: Record<string, unknown>) => normalizeDriver(d));
  },

  get: async (id: string): Promise<Driver> => {
    const res = await api.get(`/drivers/${id}`);
    return (res.data ? normalizeDriver(res.data) : res.data) as unknown as Driver;
  },
  create: async (payload: CreateDriverDTO): Promise<Driver> => {
    const res = await api.post('/drivers', payload);
    return res.data;
  },

  updateStatus: async (id: number, status: boolean): Promise<Driver> => {
    const res = await api.patch(`/drivers/${id}/status`, { is_active: status });
    return res.data;
  }
};