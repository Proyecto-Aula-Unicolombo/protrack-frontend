"use client";

import { useEffect, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RiShieldKeyholeLine } from "react-icons/ri";
import { UniversalLayout } from "@/modules/shared/layouts/UniversalLayout";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { useAuthQuery } from "@/modules/auth/login/hooks/useAuthQuery";
import { api } from "@/lib/apiClient";
import { ROUTES } from "@/modules/shared/constants/routes";
import type { NavigationItem } from "@/modules/shared/components/UniversalSidebar";
import type { TenantInfo, UserRole } from "@/types/auth";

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

function daysUntil(isoDate?: string | null): number | null {
    if (!isoDate) return null;
    const ms = new Date(isoDate).getTime() - Date.now();
    return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

export function DashboardLayoutClient({ children, navigation }: DashboardLayoutClientProps) {
    const { user, tenant, activeTenantId, setActiveTenantId, setTenant, isAuthenticated } = useAuthStore();
    const { logout } = useAuthQuery();
    const qc = useQueryClient();
    const isSuperAdmin = user?.role === "superadmin";

    const { data: meData } = useQuery({
        queryKey: ["auth-me"],
        queryFn: async () => (await api.get("/auth/me")).data as { tenant?: TenantInfo },
        enabled: isAuthenticated,
        staleTime: 60_000,
    });

    useEffect(() => {
        if (meData?.tenant) {
            setTenant(meData.tenant);
        }
    }, [meData, setTenant]);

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

    const activeTenant = meData?.tenant ?? tenant;
    const subStatus = activeTenant?.subscription_status;
    const showTrialBanner = !isSuperAdmin && subStatus === "trialing";
    const showPastDueBanner = !isSuperAdmin && (subStatus === "past_due" || subStatus === "suspended");
    const showCancelBanner = !isSuperAdmin && subStatus === "active" && activeTenant?.cancel_at_period_end;
    const trialDaysLeft = daysUntil(activeTenant?.trial_ends_at ?? activeTenant?.current_period_end);

    return (
        <UniversalLayout
            navigation={filteredNavigation}
            title={activeTenant?.name || "ProTrack"}
            logo={
                activeTenant?.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                        src={activeTenant.logo_url}
                        alt={activeTenant.name}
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

            {showPastDueBanner && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
                    <span className="font-semibold">
                        {subStatus === "suspended"
                            ? "Tu suscripción está suspendida. Regulariza el pago para reactivar el servicio."
                            : "Tu prueba o factura está vencida (periodo de gracia de 3 días). Regulariza tu plan para evitar suspensión."}
                    </span>
                    {user?.role === "admin" && (
                        <Link
                            href="/configuracion/empresa"
                            className="rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white"
                        >
                            Ir a Facturación
                        </Link>
                    )}
                </div>
            )}

            {showTrialBanner && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                    <span>
                        <strong>Periodo de prueba ({activeTenant?.plan?.toUpperCase()}):</strong>{" "}
                        {trialDaysLeft !== null
                            ? `Te quedan ${trialDaysLeft} día${trialDaysLeft === 1 ? "" : "s"} de prueba gratuita.`
                            : "Prueba activa."}
                    </span>
                    {user?.role === "admin" && (
                        <Link
                            href="/configuracion/empresa"
                            className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white"
                        >
                            Activar plan
                        </Link>
                    )}
                </div>
            )}

            {showCancelBanner && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-300 bg-slate-100 px-4 py-2.5 text-xs text-slate-800">
                    <span>
                        Tu suscripción tiene <strong>cancelación programada</strong> al final del periodo actual.
                    </span>
                    {user?.role === "admin" && (
                        <Link
                            href="/configuracion/empresa"
                            className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white"
                        >
                            Gestionar suscripción
                        </Link>
                    )}
                </div>
            )}

            {children}
        </UniversalLayout>
    );
}
