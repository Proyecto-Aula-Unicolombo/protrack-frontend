import { ProtectedRoute } from "@/modules/auth/components/ProtectRoute";

export default function B2BGroupLayout({ children }: { children: React.ReactNode }) {
    return (
        <ProtectedRoute allowedRoles={['sender', 'admin', 'superadmin']}>
            <div className="min-h-screen bg-slate-50">{children}</div>
        </ProtectedRoute>
    );
}
