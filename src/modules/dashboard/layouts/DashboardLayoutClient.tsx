"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RiShieldKeyholeLine } from "react-icons/ri";
import { UniversalLayout } from "@/modules/shared/layouts/UniversalLayout";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { useAuthQuery } from "@/modules/auth/login/hooks/useAuthQuery";
import { api } from "@/lib/apiClient";
import { ROUTES } from "@/modules/shared/constants/routes";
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
    const { user, tenant, activeTenantId, setActiveTenantId } = useAuthStore();
    const { logout } = useAuthQuery();
    const qc = useQueryClient();
    const isSuperAdmin = user?.role === "superadmin";

    const { data: tenantsList = [] } = useQuery({
        queryKey: ["superadmin-tenants-switcher"],
        queryFn: async () => (await api.get("/tenants")).data?.data || [],
        enabled: isSuperAdmin,
        staleTime: 60_000,
    });

    const filteredNavigation: NavigationGroups = {
        primary: isSuperAdmin
            ? [
                  {
                      label: "SuperAdmin SaaS",
                      href: ROUTES.dashboard.superadmin,
                      icon: <RiShieldKeyholeLine size={22} />,
                  },
                  ...navigation.primary,
              ]
            : navigation.primary.map((item) =>
                  item.href === ROUTES.dashboard.operations
                      ? { ...item, label: "Rutas y Ops" }
                      : item
              ),
        secondary: navigation.secondary,
    };

    const handleTenantSwitch = (val: string) => {
        const nextId = val === "all" ? null : Number(val);
        setActiveTenantId(nextId);
        qc.invalidateQueries();
    };

    return (
        <UniversalLayout
            navigation={filteredNavigation}
            title={tenant?.name || "ProTrack"}
            logo={
                tenant?.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={tenant.logo_url}
                        alt={tenant.name}
                        className="h-10 w-10 rounded-lg object-contain"
                    />
                ) : (
                    <Image
                        src="/brand/protrack-signal-isotipo-light.png"
                        alt="ProTrack"
                        width={40}
                        height={44}
                        className="h-10 w-auto object-contain"
                        priority
                    />
                )
            }
            userInfo={{
                name: user ? `${user.name} ${user.last_name}` : "Usuario",
                role: user ? roleLabels[user.role] : "N/A",
            }}
            onLogout={logout}
            contentClassName="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8"
        >
            {isSuperAdmin && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-indigo-900">
                        Modo SuperAdmin ·{" "}
                        {activeTenantId
                            ? `Filtrando empresa #${activeTenantId}`
                            : "Vista Global (Todas las empresas)"}
                    </span>
                    <select
                        value={activeTenantId ? String(activeTenantId) : "all"}
                        onChange={(e) => handleTenantSwitch(e.target.value)}
                        className="rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800"
                    >
                        <option value="all">Todas las empresas (Vista Global)</option>
                        {tenantsList.map((t: { id: number; name: string; slug: string; is_active: boolean }) => (
                            <option key={t.id} value={String(t.id)}>
                                {t.name} ({t.slug}){!t.is_active ? " [Suspendida]" : ""}
                            </option>
                        ))}
                    </select>
                </div>
            )}
            {children}
        </UniversalLayout>
    );
}
