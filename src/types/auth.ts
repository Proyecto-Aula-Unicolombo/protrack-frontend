export type UserRole = 'superadmin' | 'admin' | 'coord' | 'driver' | 'sender';

export interface TenantInfo {
    id: number;
    name: string;
    slug: string;
    plan: string;
    logo_url?: string;
    primary_color?: string;
    secondary_color?: string;
    currency?: string;
    timezone?: string;
    tax_rate?: number;
    default_lat?: number;
    default_lng?: number;
    package_prefix?: string;
    custom_domain?: string;
    trial_ends_at?: string | null;
    subscription_status?: string;
    current_period_end?: string | null;
    cancel_at_period_end?: boolean;
    is_active: boolean;
    features?: Record<string, boolean>;
}

export interface LoginRequest {
    email: string;
    password: string;
    tenant_slug?: string;
}

export interface LoginResponse {
    token: string;
    refresh_token?: string;
    user: User;
    tenant?: TenantInfo;
}

export interface User {
    id: number;
    tenant_id?: number;
    name: string;
    last_name: string;
    email: string;
    role: UserRole;
    driver_id?: number;
    sender_id?: number;
}

export interface AuthState {
    token: string | null;
    refreshToken: string | null;
    user: User | null;
    tenant: TenantInfo | null;
    activeTenantId: number | null; // Used ONLY by superadmin to inspect a single tenant; null = Global View
    isAuthenticated: boolean;
}
