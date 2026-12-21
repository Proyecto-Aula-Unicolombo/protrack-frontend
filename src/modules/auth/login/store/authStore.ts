import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { AuthState, TenantInfo, User } from '@/types/auth';

interface AuthStore extends AuthState {
    setAuth: (token: string, user: User, refreshToken?: string | null, tenant?: TenantInfo | null) => void;
    setTenant: (tenant: TenantInfo | null) => void;
    setActiveTenantId: (tenantId: number | null) => void;
    clearAuth: () => void;
    updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthStore>()(
    persist(
        (set) => ({
            token: null,
            refreshToken: null,
            user: null,
            tenant: null,
            activeTenantId: null,
            isAuthenticated: false,

            setAuth: (token: string, user: User, refreshToken?: string | null, tenant?: TenantInfo | null) => {
                set((state) => ({
                    token,
                    refreshToken: refreshToken ?? null,
                    user,
                    tenant: tenant !== undefined ? tenant : state.tenant,
                    activeTenantId: user.role === 'superadmin' ? state.activeTenantId : (user.tenant_id ?? null),
                    isAuthenticated: true,
                }));
            },

            setTenant: (tenant: TenantInfo | null) => set({ tenant }),

            setActiveTenantId: (tenantId: number | null) => set({ activeTenantId: tenantId }),

            clearAuth: () => {
                set({
                    token: null,
                    refreshToken: null,
                    user: null,
                    tenant: null,
                    activeTenantId: null,
                    isAuthenticated: false,
                });
            },

            updateUser: (userData: Partial<User>) => {
                set((state) => ({
                    user: state.user ? { ...state.user, ...userData } : null,
                }));
            },
        }),
        {
            name: 'auth-storage',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                token: state.token,
                refreshToken: state.refreshToken,
                user: state.user,
                tenant: state.tenant,
                activeTenantId: state.activeTenantId,
                isAuthenticated: state.isAuthenticated,
            }),
        }
    )
);
