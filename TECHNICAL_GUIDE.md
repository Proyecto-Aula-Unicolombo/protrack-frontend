# 🔧 Guía Técnica - Frontend

## 📋 Contenido

1. [Patrones de Arquitectura](#patrones-de-arquitectura)
2. [Validación de Formularios](#validación-de-formularios)
3. [Integración con API](#integración-con-api)
4. [Componentes Reutilizables](#componentes-reutilizables)
5. [Ejemplos de Código](#ejemplos-de-código)

---

## 🏗 Patrones de Arquitectura

### Estructura de Módulo Funcional

Cada módulo sigue el patrón **Feature-Based Architecture**:

```
feature/
├── components/       # Componentes específicos
├── hooks/           # Custom hooks + React Query
├── schemas/         # Validación Zod
├── stores/          # Zustand stores
└── ui/              # Páginas wrapper
```

### Ejemplo Completo: Módulo de Conductores

#### 1. Schema de Validación (Zod)

```typescript
// drivers/schemas/createDriver.schema.ts
import { z } from 'zod';

export const createDriverSchema = z.object({
    name: z.string()
        .min(2, 'El nombre debe tener al menos 2 caracteres')
        .max(50, 'El nombre no puede exceder 50 caracteres'),
    lastName: z.string()
        .min(2, 'El apellido debe tener al menos 2 caracteres'),
    email: z.string()
        .email('Email inválido'),
    phoneNumber: z.string()
        .regex(/^\+?[1-9]\d{1,14}$/, 'Formato de teléfono inválido'),
    license: z.string()
        .min(5, 'La licencia debe tener al menos 5 caracteres'),
    vehicleId: z.number()
        .optional(),
});

export type CreateDriverInput = z.infer<typeof createDriverSchema>;

export const createDriverDefaults: Partial<CreateDriverInput> = {
    name: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    license: '',
};
```

#### 2. Zustand Store

```typescript
// drivers/stores/driverStore.ts
import { create } from 'zustand';
import { Driver } from '@/types/driver.types';
import { driversMock, addDriverToMock, updateDriverInMock } from '@/mocks/drivers';

interface DriverState {
    drivers: Driver[];
    isLoading: boolean;
    error: string | null;
    
    // Actions
    createDriver: (driver: Omit<Driver, 'id'>) => Promise<void>;
    updateDriver: (id: number, driver: Partial<Driver>) => Promise<void>;
    deleteDriver: (id: number) => Promise<void>;
    addDriver: (driver: Driver) => void;
    updateDriverStatus: (id: number, status: Driver['status']) => void;
}

export const useDriverStore = create<DriverState>((set, get) => ({
    drivers: driversMock,
    isLoading: false,
    error: null,
    
    createDriver: async (driverData) => {
        set({ isLoading: true, error: null });
        try {
            // Simular llamada API
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            const newDriver: Driver = {
                ...driverData,
                id: Date.now(),
                status: 'Activo',
                createdAt: new Date().toISOString(),
            };
            
            addDriverToMock(newDriver);
            set({ isLoading: false });
        } catch (error) {
            set({ 
                isLoading: false, 
                error: 'Error al crear el conductor' 
            });
            throw error;
        }
    },
    
    updateDriver: async (id, driverData) => {
        set({ isLoading: true, error: null });
        try {
            await new Promise(resolve => setTimeout(resolve, 1000));
            updateDriverInMock(id, driverData);
            set({ isLoading: false });
        } catch (error) {
            set({ 
                isLoading: false, 
                error: 'Error al actualizar el conductor' 
            });
            throw error;
        }
    },
    
    deleteDriver: async (id) => {
        set({ isLoading: true, error: null });
        try {
            await new Promise(resolve => setTimeout(resolve, 500));
            // Implementar lógica de eliminación
            set({ isLoading: false });
        } catch (error) {
            set({ 
                isLoading: false, 
                error: 'Error al eliminar el conductor' 
            });
            throw error;
        }
    },
    
    addDriver: (driver) => {
        set(state => ({
            drivers: [...state.drivers, driver]
        }));
    },
    
    updateDriverStatus: (id, status) => {
        set(state => ({
            drivers: state.drivers.map(d => 
                d.id === id ? { ...d, status } : d
            )
        }));
    },
}));
```

#### 3. React Query Hook

```typescript
// drivers/hooks/useDriverQueryStore.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useDriverStore } from '../stores/driverStore';
import { CreateDriverInput } from '../schemas/createDriver.schema';
import { toast } from 'sonner';

export function useDriverQueryStore() {
    const queryClient = useQueryClient();
    const { createDriver, updateDriver, deleteDriver } = useDriverStore();
    
    // Mutation para crear
    const createDriverMutation = useMutation({
        mutationFn: async (driverData: CreateDriverInput) => {
            await createDriver(driverData);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drivers'] });
            toast.success('Conductor creado exitosamente');
        },
        onError: (error) => {
            console.error('Error creating driver:', error);
            toast.error('Error al crear el conductor');
        },
    });
    
    // Mutation para actualizar
    const updateDriverMutation = useMutation({
        mutationFn: async ({ id, data }: { id: number; data: Partial<Driver> }) => {
            await updateDriver(id, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drivers'] });
            toast.success('Conductor actualizado exitosamente');
        },
        onError: () => {
            toast.error('Error al actualizar el conductor');
        },
    });
    
    // Mutation para eliminar
    const deleteDriverMutation = useMutation({
        mutationFn: async (id: number) => {
            await deleteDriver(id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drivers'] });
            toast.success('Conductor eliminado exitosamente');
        },
        onError: () => {
            toast.error('Error al eliminar el conductor');
        },
    });
    
    return {
        // Create
        createDriverAsync: createDriverMutation.mutateAsync,
        isCreating: createDriverMutation.isPending,
        
        // Update
        updateDriverAsync: updateDriverMutation.mutateAsync,
        isUpdating: updateDriverMutation.isPending,
        
        // Delete
        deleteDriverAsync: deleteDriverMutation.mutateAsync,
        isDeleting: deleteDriverMutation.isPending,
    };
}
```

#### 4. Componente de Formulario

```typescript
// drivers/components/DriverForm.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createDriverSchema, CreateDriverInput, createDriverDefaults } from '../schemas/createDriver.schema';
import { useDriverQueryStore } from '../hooks/useDriverQueryStore';
import { FormField } from '@/modules/shared/form/FormField';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/modules/shared/constants/routes';

interface DriverFormProps {
    driver?: Driver;
    mode: 'create' | 'edit';
}

export function DriverForm({ driver, mode }: DriverFormProps) {
    const router = useRouter();
    const { createDriverAsync, updateDriverAsync, isCreating, isUpdating } = useDriverQueryStore();
    
    const form = useForm<CreateDriverInput>({
        resolver: zodResolver(createDriverSchema),
        defaultValues: driver || createDriverDefaults,
    });
    
    const { control, handleSubmit, formState: { errors } } = form;
    
    const onSubmit = async (data: CreateDriverInput) => {
        try {
            if (mode === 'create') {
                await createDriverAsync(data);
            } else if (driver) {
                await updateDriverAsync({ id: driver.id, data });
            }
            router.push(ROUTES.dashboard.drivers);
        } catch (error) {
            console.error('Form submission error:', error);
        }
    };
    
    const isLoading = mode === 'create' ? isCreating : isUpdating;
    
    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                    label="Nombre"
                    name="name"
                    control={control}
                    error={errors.name}
                    placeholder="Juan"
                    required
                />
                
                <FormField
                    label="Apellido"
                    name="lastName"
                    control={control}
                    error={errors.lastName}
                    placeholder="Pérez"
                    required
                />
                
                <FormField
                    label="Email"
                    name="email"
                    type="email"
                    control={control}
                    error={errors.email}
                    placeholder="juan@example.com"
                    required
                />
                
                <FormField
                    label="Teléfono"
                    name="phoneNumber"
                    control={control}
                    error={errors.phoneNumber}
                    placeholder="+57 300 123 4567"
                    required
                />
                
                <FormField
                    label="Licencia"
                    name="license"
                    control={control}
                    error={errors.license}
                    placeholder="ABC123456"
                    required
                />
                
                <FormField
                    label="Vehículo (Opcional)"
                    name="vehicleId"
                    type="select"
                    control={control}
                    error={errors.vehicleId}
                    options={vehicleOptions}
                />
            </div>
            
            <div className="flex gap-4">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="px-6 py-2 border rounded-lg hover:bg-gray-50"
                >
                    Cancelar
                </button>
                
                <button
                    type="submit"
                    disabled={isLoading}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                    {isLoading 
                        ? (mode === 'create' ? 'Creando...' : 'Actualizando...') 
                        : (mode === 'create' ? 'Crear Conductor' : 'Actualizar Conductor')
                    }
                </button>
            </div>
        </form>
    );
}

// Wrapper para compatibilidad
export function CreateDriverForm() {
    return <DriverForm mode="create" />;
}
```

---

## ✅ Validación de Formularios

### Patrones de Validación con Zod

#### Validaciones Básicas

```typescript
import { z } from 'zod';

const schema = z.object({
    // String básico
    name: z.string(),
    
    // String con longitud
    username: z.string().min(3).max(20),
    
    // Email
    email: z.string().email(),
    
    // Número
    age: z.number().min(18).max(120),
    
    // Opcional
    nickname: z.string().optional(),
    
    // Con valor por defecto
    role: z.string().default('user'),
    
    // Enum
    status: z.enum(['active', 'inactive', 'pending']),
});
```

#### Validaciones Personalizadas

```typescript
const driverSchema = z.object({
    phoneNumber: z.string()
        .regex(/^\+?[1-9]\d{1,14}$/, {
            message: 'Número de teléfono inválido. Use formato internacional: +57 300 123 4567'
        }),
    
    license: z.string()
        .transform(val => val.toUpperCase())
        .refine(val => /^[A-Z0-9]+$/.test(val), {
            message: 'La licencia solo puede contener letras y números'
        }),
    
    birthDate: z.string()
        .refine(val => {
            const date = new Date(val);
            const age = new Date().getFullYear() - date.getFullYear();
            return age >= 18;
        }, {
            message: 'El conductor debe ser mayor de 18 años'
        }),
});
```

#### Validación Condicional

```typescript
const userSchema = z.object({
    role: z.enum(['admin', 'driver', 'client']),
    
    // Campo requerido solo si es conductor
    license: z.string().optional(),
    vehicleId: z.number().optional(),
}).refine(data => {
    if (data.role === 'driver') {
        return !!data.license && !!data.vehicleId;
    }
    return true;
}, {
    message: 'Los conductores deben tener licencia y vehículo asignado',
    path: ['license'],
});
```

#### Validación de Contraseñas

```typescript
const passwordSchema = z.object({
    password: z.string()
        .min(8, 'La contraseña debe tener al menos 8 caracteres')
        .regex(/[A-Z]/, 'Debe contener al menos una mayúscula')
        .regex(/[a-z]/, 'Debe contener al menos una minúscula')
        .regex(/[0-9]/, 'Debe contener al menos un número'),
    
    confirmPassword: z.string(),
}).refine(data => data.password === data.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
});
```

---

## 🔌 Integración con API

### Configuración de Axios

```typescript
// lib/axios.ts
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request Interceptor
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('authToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response Interceptor
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('authToken');
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);
```

### Repository Pattern

```typescript
// drivers/repository/driverRepository.ts
import { apiClient } from '@/lib/axios';
import { Driver, CreateDriverInput } from '@/types/driver.types';

export const driverRepository = {
    // GET /drivers
    getAll: async (): Promise<Driver[]> => {
        const response = await apiClient.get('/drivers');
        return response.data;
    },
    
    // GET /drivers/:id
    getById: async (id: number): Promise<Driver> => {
        const response = await apiClient.get(`/drivers/${id}`);
        return response.data;
    },
    
    // POST /drivers
    create: async (data: CreateDriverInput): Promise<Driver> => {
        const response = await apiClient.post('/drivers', data);
        return response.data;
    },
    
    // PUT /drivers/:id
    update: async (id: number, data: Partial<Driver>): Promise<Driver> => {
        const response = await apiClient.put(`/drivers/${id}`, data);
        return response.data;
    },
    
    // DELETE /drivers/:id
    delete: async (id: number): Promise<void> => {
        await apiClient.delete(`/drivers/${id}`);
    },
    
    // GET /drivers/available
    getAvailable: async (): Promise<Driver[]> => {
        const response = await apiClient.get('/drivers/available');
        return response.data;
    },
};
```

### Uso con React Query

```typescript
// drivers/hooks/useDrivers.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { driverRepository } from '../repository/driverRepository';
import { toast } from 'sonner';

export function useDrivers() {
    const queryClient = useQueryClient();
    
    // Query para obtener todos
    const driversQuery = useQuery({
        queryKey: ['drivers'],
        queryFn: driverRepository.getAll,
        staleTime: 5 * 60 * 1000, // 5 minutos
    });
    
    // Query para obtener uno
    const useDriver = (id: number) => useQuery({
        queryKey: ['drivers', id],
        queryFn: () => driverRepository.getById(id),
        enabled: !!id,
    });
    
    // Mutation para crear
    const createMutation = useMutation({
        mutationFn: driverRepository.create,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drivers'] });
            toast.success('Conductor creado');
        },
        onError: (error) => {
            toast.error('Error al crear conductor');
            console.error(error);
        },
    });
    
    // Mutation para actualizar
    const updateMutation = useMutation({
        mutationFn: ({ id, data }: { id: number; data: Partial<Driver> }) =>
            driverRepository.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drivers'] });
            toast.success('Conductor actualizado');
        },
        onError: () => {
            toast.error('Error al actualizar conductor');
        },
    });
    
    // Mutation para eliminar
    const deleteMutation = useMutation({
        mutationFn: driverRepository.delete,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['drivers'] });
            toast.success('Conductor eliminado');
        },
        onError: () => {
            toast.error('Error al eliminar conductor');
        },
    });
    
    return {
        drivers: driversQuery.data,
        isLoading: driversQuery.isLoading,
        error: driversQuery.error,
        
        useDriver,
        
        createDriver: createMutation.mutateAsync,
        updateDriver: updateMutation.mutateAsync,
        deleteDriver: deleteMutation.mutateAsync,
        
        isCreating: createMutation.isPending,
        isUpdating: updateMutation.isPending,
        isDeleting: deleteMutation.isPending,
    };
}
```

---

## 🧩 Componentes Reutilizables

### Table Component

```typescript
// shared/ui/Table.tsx
interface Column<T> {
    header: string;
    accessor: keyof T | ((row: T) => React.ReactNode);
    className?: string;
}

interface TableProps<T> {
    data: T[];
    columns: Column<T>[];
    onRowClick?: (row: T) => void;
}

export function Table<T>({ data, columns, onRowClick }: TableProps<T>) {
    return (
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                    <tr>
                        {columns.map((col, idx) => (
                            <th key={idx} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                                {col.header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                    {data.map((row, idx) => (
                        <tr 
                            key={idx}
                            onClick={() => onRowClick?.(row)}
                            className={onRowClick ? 'cursor-pointer hover:bg-gray-50' : ''}
                        >
                            {columns.map((col, colIdx) => (
                                <td key={colIdx} className={`px-6 py-4 whitespace-nowrap ${col.className || ''}`}>
                                    {typeof col.accessor === 'function' 
                                        ? col.accessor(row)
                                        : row[col.accessor]
                                    }
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
```

### Uso del Table Component

```typescript
const columns = [
    { header: 'ID', accessor: 'id' },
    { header: 'Nombre', accessor: (row) => `${row.name} ${row.lastName}` },
    { header: 'Email', accessor: 'email' },
    { 
        header: 'Estado', 
        accessor: (row) => (
            <Badge color={row.status === 'Activo' ? 'green' : 'red'}>
                {row.status}
            </Badge>
        )
    },
    {
        header: 'Acciones',
        accessor: (row) => (
            <div className="flex gap-2">
                <button onClick={() => handleEdit(row.id)}>
                    <FiEdit />
                </button>
                <button onClick={() => handleDelete(row.id)}>
                    <FiTrash />
                </button>
            </div>
        )
    },
];

<Table data={drivers} columns={columns} />
```

---

## 📝 Mejores Prácticas

### Organización de Imports

```typescript
// 1. React y Next.js
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// 2. Librerías externas
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FiUser, FiMail } from 'react-icons/fi';

// 3. Tipos y schemas
import { Driver } from '@/types/driver.types';
import { createDriverSchema } from '../schemas/createDriver.schema';

// 4. Hooks y stores
import { useDriverQueryStore } from '../hooks/useDriverQueryStore';

// 5. Componentes
import { FormField } from '@/modules/shared/form/FormField';
import { PageHeader } from '@/modules/shared/components/PageHeader';

// 6. Constantes y utilidades
import { ROUTES } from '@/modules/shared/constants/routes';
```

### Manejo de Errores

```typescript
try {
    await createDriverAsync(data);
    toast.success('Operación exitosa');
    router.push(ROUTES.dashboard.drivers);
} catch (error) {
    if (error instanceof AxiosError) {
        const message = error.response?.data?.message || 'Error del servidor';
        toast.error(message);
    } else {
        toast.error('Error inesperado');
    }
    console.error('Error:', error);
}
```

### Loading States

```typescript
function DriverList() {
    const { drivers, isLoading, error } = useDrivers();
    
    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Spinner size="lg" />
            </div>
        );
    }
    
    if (error) {
        return (
            <div className="text-center text-red-600 p-4">
                Error al cargar conductores: {error.message}
            </div>
        );
    }
    
    if (!drivers || drivers.length === 0) {
        return (
            <div className="text-center text-gray-500 p-8">
                No hay conductores registrados
            </div>
        );
    }
    
    return <Table data={drivers} columns={columns} />;
}
```

---

Generado para el proyecto de Logística - Universidad © 2024
