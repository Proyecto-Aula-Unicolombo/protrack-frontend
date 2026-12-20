import { ProtectedRoute } from "@/modules/auth/components/ProtectRoute";
import { DashboardLayout } from "@/modules/dashboard/layouts/DashboardLayout";

export default function DashboardGroupLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <ProtectedRoute allowedRoles={['superadmin', 'admin', 'coord']}>
            <DashboardLayout>{children}</DashboardLayout>
        </ProtectedRoute>
    );
}
