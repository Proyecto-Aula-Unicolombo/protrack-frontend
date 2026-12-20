import type { ReactNode } from "react";
import { ROUTES } from "@/modules/shared/constants/routes";
import { GoHome } from 'react-icons/go';
import { BsBoxSeam, BsBuilding } from 'react-icons/bs';
import { PiUsers, PiTruck, PiPackage } from 'react-icons/pi';
import { RiErrorWarningLine, RiSettings4Line, RiRouteLine } from 'react-icons/ri';
import { FiMapPin } from 'react-icons/fi';

export type NavigationItem = {
    label: string;
    href: string;
    icon: ReactNode;
};

type NavigationGroups = {
    primary: NavigationItem[];
    secondary: NavigationItem;
};

export const dashboardNavigation: NavigationGroups = {
    primary: [
        { label: "Panel KPIs", href: ROUTES.dashboard.panel, icon: <GoHome size={22} /> },
        { label: "Rastreo en Vivo", href: ROUTES.dashboard.tracking, icon: <FiMapPin size={22} /> },
        { label: "Órdenes", href: ROUTES.dashboard.orders, icon: <BsBoxSeam size={22} /> },
        { label: "Paquetes", href: ROUTES.dashboard.packages, icon: <PiPackage size={22} /> },
        { label: "Conductores", href: ROUTES.dashboard.drivers, icon: <PiUsers size={22} /> },
        { label: "Vehículos", href: ROUTES.dashboard.vehicles, icon: <PiTruck size={22} /> },
        { label: "Incidencias", href: ROUTES.dashboard.incidents, icon: <RiErrorWarningLine size={22} /> },
        { label: "Empresas B2B", href: ROUTES.dashboard.senders, icon: <BsBuilding size={22} /> },
        { label: "Rutas y SaaS", href: ROUTES.dashboard.operations, icon: <RiRouteLine size={22} /> },
    ],
    secondary: { label: "Configuración", href: ROUTES.dashboard.settings, icon: <RiSettings4Line size={22} /> },
};
