export type UserRole = 'superadmin' | 'admin' | 'coord' | 'driver' | 'sender';

export interface LoginRequest {
    email: string;
    password: string;
}

export interface LoginResponse {
    token: string;
    refresh_token?: string;
    user: User;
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
    isAuthenticated: boolean;
}
