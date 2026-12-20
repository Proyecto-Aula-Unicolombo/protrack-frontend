"use client";

import Image from "next/image";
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
                <Image
                    src="/brand/protrack-signal-isotipo-light.png"
                    alt="ProTrack Conductor"
                    width={36}
                    height={40}
                    className="h-9 w-auto object-contain"
                    priority
                />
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
