"use client";

import { UniversalLayout } from "@/modules/shared/layouts/UniversalLayout";
import { driverNavigation } from "../constants/navigation";
import { ROUTES } from "@/modules/shared/constants/routes";
import { useAuthStore } from "@/modules/auth/login/store/authStore";
import { useAuthQuery } from "@/modules/auth/login/hooks/useAuthQuery";

interface DriverLayoutProps {
    children: React.ReactNode;
}

export function DriverLayout({ children }: DriverLayoutProps) {
    const { user } = useAuthStore();
    const { logout } = useAuthQuery();

    return (
        <UniversalLayout
            navigation={driverNavigation}
            title="ProTrack Conductor"
            logo={
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-bold">
                    PT
                </div>
            }
            userInfo={{
                name: user ? `${user.name} ${user.last_name}` : "Conductor",
                role: user?.driver_id ? `Conductor #${user.driver_id}` : "Conductor",
            }}
            profileUrl={ROUTES.driver.profile}
            onLogout={logout}
            contentClassName="flex-1 p-4 sm:p-6 lg:p-8"
        >
            {children}
        </UniversalLayout>
    );
}
