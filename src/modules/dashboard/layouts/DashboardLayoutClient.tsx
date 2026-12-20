"use client";

import type { ReactNode } from "react";
import Image from "next/image";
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
                <Image
                    src="/brand/protrack-signal-isotipo-light.png"
                    alt="ProTrack"
                    width={40}
                    height={44}
                    className="h-10 w-auto object-contain"
                    priority
                />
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
