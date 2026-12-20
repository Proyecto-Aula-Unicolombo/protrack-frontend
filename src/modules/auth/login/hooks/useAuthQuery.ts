import { useMutation, useQueryClient } from '@tanstack/react-query';
import { authRepository } from '@/modules/auth/repository/authRepository';
import { useAuthStore } from '../store/authStore';
import { api } from '@/lib/apiClient';
import type { LoginRequest } from '@/types/auth';

export function useAuthQuery() {
    const { setAuth, clearAuth } = useAuthStore();
    const queryClient = useQueryClient();

    const loginMutation = useMutation({
        mutationFn: (credentials: LoginRequest) => authRepository.login(credentials),
        onSuccess: (data) => {
            setAuth(data.token, data.user, data.refresh_token ?? null);
        },
    });

    const logout = async () => {
        try {
            await api.post('/auth/logout');
        } catch {
            // Best-effort cookie clear on server
        }
        clearAuth();
        queryClient.clear();
        if (typeof window !== 'undefined') {
            window.location.href = '/';
        }
    };

    return {
        login: loginMutation.mutate,
        loginAsync: loginMutation.mutateAsync,
        isLoggingIn: loginMutation.isPending,
        loginError: loginMutation.error,
        logout,
    };
}
