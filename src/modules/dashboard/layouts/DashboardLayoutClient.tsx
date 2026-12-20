"use client";

import type { ReactNode } from "react";
import { UniversalLayout } from "@/modules/shared/layouts/UniversalLayout";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { useAuthQuery } from "@/modules/auth/login/hooks/useAuthQuery";
import type { NavigationItem } from "@/modules/shared/components/UniversalSidebar";
import type { UserRole } from "@/types/auth";

type NavigationGroups = {
    primary: NavigationItem[];
    secondary?: NavigationItem;
};

interface DashboardLayoutClientProps {
    children: ReactNode;
    navigation: NavigationGroups;
}

const roleLabels: Record<UserRole, string> = {
    superadmin: "Super Administrador",
    admin: "Administrador",
    coord: "Coordinador",
    driver: "Conductor",
    sender: "Empresa B2B",
};

export function DashboardLayoutClient({ children, navigation }: DashboardLayoutClientProps) {
    const { user } = useAuthStore();
    const { logout } = useAuthQuery();

    return (
        <UniversalLayout
            navigation={navigation}
            title="ProTrack"
            logo={
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-600 text-lg font-bold text-white shadow-sm">
                    PT
                </div>
            }
            userInfo={{
                name: user ? `${user.name} ${user.last_name}` : "Usuario",
                role: user ? roleLabels[user.role] : "N/A",
            }}
            onLogout={logout}
            contentClassName="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10"
        >
            {children}
        </UniversalLayout>
    );
}
