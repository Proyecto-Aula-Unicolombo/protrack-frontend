"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/modules/auth/login/store/authStore';
import { ROUTES } from '@/modules/shared/constants/routes';
import type { UserRole } from '@/types/auth';

interface ProtectedRouteProps {
    children: React.ReactNode;
    allowedRoles?: UserRole[];
}

function isTokenExpired(token: string): boolean {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return false;
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (typeof payload.exp === 'number') {
            return Date.now() >= payload.exp * 1000;
        }
        return false;
    } catch {
        return false;
    }
}

export function getHomeRouteForRole(role?: UserRole): string {
    switch (role) {
        case 'driver':
            return ROUTES.driver.orders;
        case 'sender':
            return ROUTES.b2b.portal;
        default:
            return ROUTES.dashboard.panel;
    }
}

function LoadingScreen() {
    return (
        <div className="flex items-center justify-center min-h-screen bg-slate-50">
            <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-sm text-slate-600">Verificando sesión en ProTrack...</p>
            </div>
        </div>
    );
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
    const router = useRouter();
    const { isAuthenticated, user, token, clearAuth } = useAuthStore();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted) return;
        if (!isAuthenticated || !token || isTokenExpired(token)) {
            if (token && isTokenExpired(token)) {
                clearAuth();
            }
            router.replace(ROUTES.auth.login);
            return;
        }
        if (allowedRoles && user && !allowedRoles.includes(user.role)) {
            router.replace(getHomeRouteForRole(user.role));
        }
    }, [mounted, isAuthenticated, token, user, allowedRoles, router, clearAuth]);

    if (!mounted || !isAuthenticated || !token || isTokenExpired(token)) {
        return <LoadingScreen />;
    }

    if (allowedRoles && user && !allowedRoles.includes(user.role)) {
        return <LoadingScreen />;
    }

    return <>{children}</>;
}
