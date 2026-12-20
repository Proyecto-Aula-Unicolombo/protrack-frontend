# 📦 Documentación del Frontend - Sistema de Logística y Envíos

## 📋 Tabla de Contenidos

1. [Descripción General](#descripción-general)
2. [Stack Tecnológico](#stack-tecnológico)
3. [Estructura del Proyecto](#estructura-del-proyecto)
4. [Módulos Principales](#módulos-principales)
5. [Sistema de Rutas](#sistema-de-rutas)
6. [Gestión de Estado](#gestión-de-estado)
7. [Componentes Compartidos](#componentes-compartidos)
8. [Guía de Desarrollo](#guía-de-desarrollo)

---

## 📖 Descripción General

Sistema web de logística construido con **Next.js 15** y **React 19** para gestión completa de envíos, conductores, vehículos e incidencias.

### Características Principales

- ✅ **Multi-rol**: Dashboard Admin, Portal Conductor, Seguimiento Cliente
- ✅ **Responsive**: Mobile-first con soporte desktop completo
- ✅ **Tiempo Real**: Tracking con Google Maps integrado
- ✅ **CRUD Completo**: Usuarios, conductores, vehículos, órdenes, incidencias
- ✅ **Validación Robusta**: Zod + React Hook Form
- ✅ **Estado Global**: Zustand + React Query
- ✅ **TypeScript**: Tipado estricto completo

---

## 🛠 Stack Tecnológico

### Core
- **Next.js** 15.5.6 (App Router)
- **React** 19.1.0
- **TypeScript** ^5

### Estado y Datos
- **Zustand** ^5.0.8 - Estado global
- **React Query** ^5.90.8 - Cache y datos asíncronos
- **Axios** ^1.13.2 - Cliente HTTP

### Formularios
- **React Hook Form** ^7.65.0
- **Zod** ^4.1.12 - Validación
- **@hookform/resolvers** ^5.2.2

### UI
- **Tailwind CSS** ^4
- **React Icons** ^5.5.0
- **React Select** ^5.10.2
- **Sonner** ^2.0.7 - Notificaciones

### Mapas
- **@react-google-maps/api** ^2.20.7

---

## 📁 Estructura del Proyecto

```
src/
├── app/                       # Next.js App Router
│   ├── (dashboard)/          # Dashboard Admin
│   │   ├── panel/
│   │   ├── ordenes/
│   │   ├── conductores/
│   │   ├── vehiculos/
│   │   ├── incidencias/
│   │   ├── rastreo/
│   │   └── configuracion/
│   ├── (driver)/             # Portal Conductor
│   │   └── conductor/
│   │       ├── ordenes/
│   │       ├── paquetes/
│   │       ├── historial/
│   │       ├── perfil/
│   │       └── tracking/
│   └── (client)/             # Cliente
│       └── seguimiento/
│
├── modules/                   # Módulos funcionales
│   ├── auth/                 # Autenticación
│   ├── dashboard/            # Dashboard Admin
│   │   ├── drivers/
│   │   ├── vehicles/
│   │   ├── orders/
│   │   ├── users/
│   │   └── incidents/
│   ├── driver/               # Portal Conductor
│   ├── client/               # Cliente
│   └── shared/               # Compartidos
│       ├── components/
│       ├── layouts/
│       ├── ui/
│       └── utils/
│
├── mocks/                     # Datos de prueba
├── types/                     # TypeScript types
└── lib/                       # Configuraciones
```

---

## 📦 Módulos Principales

### 1. Dashboard (Admin)

**Rutas:**
- `/panel` - Dashboard principal
- `/ordenes` - Gestión de órdenes
- `/conductores` - Gestión de conductores
- `/vehiculos` - Gestión de vehículos
- `/incidencias` - Gestión de incidencias
- `/rastreo` - Tracking en tiempo real
- `/configuracion/usuarios` - Gestión de usuarios

**Características:**
- CRUD completo de todas las entidades
- Estadísticas en tiempo real
- Mapas con tracking
- Filtros avanzados
- Búsqueda con debounce

### 2. Driver (Conductor)

**Rutas:**
- `/conductor/ordenes` - Órdenes asignadas
- `/conductor/paquetes` - Paquetes
- `/conductor/historial` - Historial de entregas
- `/conductor/perfil` - Perfil del conductor

**Características:**
- Vista mobile-first
- Órdenes filtradas por conductor
- Estados visuales claros
- Navegación intuitiva

### 3. Client (Cliente)

**Rutas:**
- `/seguimiento` - Búsqueda de pedido
- `/seguimiento/:orderNumber` - Tracking

**Características:**
- Tracking en tiempo real
- Mapa con ubicación
- Información del conductor
- Timeline del pedido
- Actualización automática

---

## 🗺 Sistema de Rutas

### Configuración Centralizada

```typescript
// src/modules/shared/constants/routes.ts
export const ROUTES = {
    auth: {
        login: "/",
    },
    dashboard: {
        panel: "/panel",
        orders: "/ordenes",
        createOrder: "/ordenes/crear",
        orderDetail: (id: number) => `/ordenes/${id}`,
        drivers: "/conductores",
        vehicles: "/vehiculos",
        incidents: "/incidencias",
        tracking: "/rastreo",
    },
    settings: {
        users: "/configuracion/usuarios",
        createUser: "/configuracion/usuarios/crear",
        editUser: (id: number) => `/configuracion/usuarios/${id}/editar`,
    },
    driver: {
        orders: "/conductor/ordenes",
        orderDetail: (id: number) => `/conductor/ordenes/${id}`,
        packages: "/conductor/paquetes",
        history: "/conductor/historial",
        profile: "/conductor/perfil",
    },
    client: {
        tracking: "/seguimiento",
        trackOrder: (num: string) => `/seguimiento/${num}`,
    }
};
```

### Uso en Componentes

```typescript
import { ROUTES } from '@/modules/shared/constants/routes';
import { useRouter } from 'next/navigation';

const router = useRouter();
router.push(ROUTES.dashboard.orders);
router.push(ROUTES.dashboard.orderDetail(123));
```

---

## 🔄 Gestión de Estado

### Patrón Zustand + React Query

Cada módulo funcional sigue este patrón:

#### 1. Zustand Store

```typescript
// stores/driverStore.ts
export const useDriverStore = create<DriverState>((set) => ({
    drivers: driversMock,
    isLoading: false,
    error: null,
    
    createDriver: async (data) => {
        set({ isLoading: true });
        // Lógica de creación
        set({ isLoading: false });
    },
}));
```

#### 2. React Query Hook

```typescript
// hooks/useDriverQueryStore.ts
export function useDriverQueryStore() {
    const { createDriver } = useDriverStore();
    
    const createMutation = useMutation({
        mutationFn: createDriver,
        onSuccess: () => {
            toast.success('Conductor creado');
        },
    });
    
    return {
        createDriverAsync: createMutation.mutateAsync,
        isCreating: createMutation.isPending,
    };
}
```

#### 3. Uso en Componente

```typescript
export function CreateDriverForm() {
    const { createDriverAsync, isCreating } = useDriverQueryStore();
    
    const onSubmit = async (data) => {
        await createDriverAsync(data);
        router.push(ROUTES.dashboard.drivers);
    };
    
    return <form onSubmit={handleSubmit(onSubmit)}>...</form>;
}
```

---

## 🧩 Componentes Compartidos

### UniversalSidebar

Sidebar configurable para cualquier rol.

```typescript
<UniversalSidebar
    navigation={dashboardNavigation}
    title="Logística Express"
    userInfo={{ name: "Admin", role: "Administrador" }}
    onLogout={handleLogout}
/>
```

### GoogleMap

Componente de mapa con marcadores.

```typescript
<GoogleMap
    markers={[
        { lat: 6.2442, lng: -75.5812, label: "Conductor" },
        { lat: 6.2486, lng: -75.5742, label: "Destino" },
    ]}
    zoom={14}
/>
```

### PageHeader

Header consistente para páginas.

```typescript
<PageHeader
    title="Conductores"
    description="Gestión de conductores del sistema"
    action={<button>Nuevo Conductor</button>}
/>
```

### FormField

Campo de formulario con validación.

```typescript
<FormField
    label="Nombre"
    name="name"
    control={control}
    error={errors.name}
    required
/>
```

---

## 🚀 Guía de Desarrollo

### Instalación

```bash
cd protrack-frontend
yarn install
```

### Variables de Entorno

Crear `.env`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=tu_api_key_aqui
```

### Desarrollo

```bash
# Servidor de desarrollo
yarn dev

# Abrir http://localhost:3000
```

### Build

```bash
# Compilar para producción
yarn build

# Iniciar servidor de producción
yarn start
```

### Linting

```bash
yarn lint
```

### Estructura de un Módulo Nuevo

```
module/
├── components/          # Componentes del módulo
│   └── MyForm.tsx
├── hooks/              # Custom hooks
│   └── useMyQueryStore.ts
├── schemas/            # Validación Zod
│   └── mySchema.ts
├── stores/             # Zustand store
│   └── myStore.ts
└── ui/                 # Páginas wrapper
    ├── CreatePage.tsx
    └── EditPage.tsx
```

### Crear un Formulario

```typescript
// 1. Schema de validación
export const mySchema = z.object({
    name: z.string().min(2),
    email: z.string().email(),
});

// 2. Componente de formulario
export function MyForm() {
    const form = useForm({
        resolver: zodResolver(mySchema),
    });
    
    return (
        <form onSubmit={form.handleSubmit(onSubmit)}>
            <FormField name="name" control={form.control} />
            <FormField name="email" control={form.control} />
        </form>
    );
}
```

### Crear una Ruta

```typescript
// 1. Agregar a routes.ts
export const ROUTES = {
    myModule: {
        list: "/mi-modulo",
        create: "/mi-modulo/crear",
    }
};

// 2. Crear archivo de ruta
// app/(dashboard)/mi-modulo/page.tsx
export default function MyModulePage() {
    return <MyModuleList />;
}
```

---

## 📚 Recursos Adicionales

### Documentación
- [Next.js Docs](https://nextjs.org/docs)
- [React Query](https://tanstack.com/query/latest)
- [Zustand](https://zustand-demo.pmnd.rs/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [React Hook Form](https://react-hook-form.com/)
- [Zod](https://zod.dev/)

### Testing

Los usuarios de prueba están en `/mocks/`:
- Admin: `admin@test.com`
- Conductor: `conductor@test.com`
- Órdenes de ejemplo en `ordersMock`

---

## 📝 Convenciones

### Nombres de Archivos
- Componentes: `PascalCase.tsx`
- Hooks: `useCamelCase.ts`
- Utilidades: `camelCase.ts`
- Tipos: `camelCase.types.ts`

### Imports
```typescript
// React/Next
import { useState } from 'react';
import { useRouter } from 'next/navigation';

// Librerías externas
import { useForm } from 'react-hook-form';

// Internos
import { ROUTES } from '@/modules/shared/constants/routes';
import { MyComponent } from '@/modules/myModule/components';
```

### TypeScript
- Usar `interface` para props de componentes
- Usar `type` para uniones y tipos complejos
- Exportar tipos relacionados juntos

---

Generado para el proyecto de Logística - Universidad © 2024
