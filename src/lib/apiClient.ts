import { useAuthStore } from '@/modules/auth/login/store/authStore';
import axios from 'axios';
import { toast } from 'sonner';

export const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export const api = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
    (config) => {
        const { token, user, activeTenantId } = useAuthStore.getState();
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        // Only superadmin can switch tenant context via X-Tenant-ID header
        if (user?.role === 'superadmin' && activeTenantId && activeTenantId > 0) {
            config.headers['X-Tenant-ID'] = String(activeTenantId);
        }
        return config;
    },
    (error) => Promise.reject(error)
);

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
    const { refreshToken, user, tenant, setAuth } = useAuthStore.getState();
    if (!refreshToken || !user) return null;
    try {
        const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refresh_token: refreshToken,
        });
        if (res.data?.token) {
            setAuth(res.data.token, user, res.data.refresh_token ?? refreshToken, tenant);
            return res.data.token as string;
        }
    } catch {
        return null;
    }
    return null;
}

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalReq = error.config;
        if (error.response?.status === 401 && originalReq && !originalReq._retried) {
            originalReq._retried = true;
            if (!refreshPromise) {
                refreshPromise = tryRefreshToken().finally(() => {
                    refreshPromise = null;
                });
            }
            const newToken = await refreshPromise;
            if (newToken) {
                originalReq.headers.Authorization = `Bearer ${newToken}`;
                return api(originalReq);
            }

            const { clearAuth } = useAuthStore.getState();
            clearAuth();
            if (typeof window !== 'undefined' && window.location.pathname !== '/') {
                window.location.href = '/';
            }
        } else if (typeof window !== 'undefined' && error.response) {
            const status = error.response.status;
            const data = error.response.data as { error?: string; message?: string; required_plan?: string } | undefined;
            if (status === 402 && (data?.error === 'quota_exceeded' || data?.error === 'storage_quota_exceeded')) {
                toast.error(data.message || 'Límite de tu plan alcanzado. Actualiza tu suscripción en Configuración → Empresa.');
            } else if (status === 403 && data?.error === 'feature_disabled') {
                const reqPlan = data.required_plan ? ` (plan ${data.required_plan.toUpperCase()} o superior)` : '';
                toast.error(data.message || `Función no disponible en tu plan actual${reqPlan}.`);
            } else if (status === 403 && data?.error === 'tenant_suspended') {
                toast.error(data.message || 'La empresa se encuentra suspendida. Verifica el estado de tu suscripción.');
            }
        }
        return Promise.reject(error);
    }
);

export function resolveMediaUrl(url?: string | null): string | null {
    if (!url) return null;
    const trimmed = url.trim();
    if (!trimmed) return null;
    if (
        trimmed.startsWith('http://') ||
        trimmed.startsWith('https://') ||
        trimmed.startsWith('data:image/')
    ) {
        return trimmed;
    }
    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/api/v1/media/')) {
        return `${API_ORIGIN}${trimmed}`;
    }
    return `data:image/jpeg;base64,${trimmed}`;
}
