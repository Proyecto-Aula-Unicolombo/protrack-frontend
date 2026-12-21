import { ActionCard } from "@/modules/shared/components/ActionCard";
import { PageHeader } from "@/modules/dashboard/components/PageHeader";
import { ROUTES } from "@/modules/shared/constants/routes";
import { PiUsersThreeLight, PiBuildingsLight } from "react-icons/pi";

export function ConfigurationPage() {
    return (
        <div className="space-y-10">
            <PageHeader eyebrow="Configuración" title="Configuración" />

            <div className="grid gap-3 md:grid-cols-2">
                <ActionCard
                    title="Usuarios y Roles"
                    description="Gestiona los usuarios y sus roles dentro de tu empresa. Define permisos específicos para controlar el acceso."
                    icon={<PiUsersThreeLight size={28} />}
                    tone="primary"
                    actionLabel="Administrar usuarios"
                    href={ROUTES.settings.users}
                />
                <ActionCard
                    title="Empresa, Marca Blanca y Plan SaaS"
                    description="Configura logo, colores, correo de alertas, moneda, IVA, integraciones cifradas, invitaciones, suscripción y exportación Ley 1581."
                    icon={<PiBuildingsLight size={28} />}
                    tone="primary"
                    actionLabel="Configurar empresa"
                    href={ROUTES.settings.company}
                />
            </div>
        </div>
    );
}
