import { ProtectedRoute } from "@/modules/auth/components/ProtectRoute";
import { DriverLayout } from "@/modules/driver/layouts/DriverLayout";

export default function DriverGroupLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <ProtectedRoute allowedRoles={['driver', 'admin', 'superadmin']}>
            <DriverLayout>{children}</DriverLayout>
        </ProtectedRoute>
    );
}
