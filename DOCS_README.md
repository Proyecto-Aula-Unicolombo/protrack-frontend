# 📚 Documentación del Frontend - Sistema de Logística

Bienvenido a la documentación completa del frontend del sistema de logística y envíos.

## 📖 Documentos Disponibles

### 1. [FRONTEND_DOCUMENTATION.md](./FRONTEND_DOCUMENTATION.md)
**Documentación General del Frontend**

Descripción completa del proyecto, arquitectura, módulos y estructura:
- Stack tecnológico
- Estructura del proyecto
- Módulos principales (Dashboard, Driver, Client)
- Sistema de rutas
- Gestión de estado (Zustand + React Query)
- Componentes compartidos
- Guía de desarrollo

**Ideal para:** Nuevos desarrolladores, overview del proyecto

---

### 2. [TECHNICAL_GUIDE.md](./TECHNICAL_GUIDE.md)
**Guía Técnica Detallada**

Patrones de implementación y ejemplos de código:
- Patrones de arquitectura
- Validación de formularios con Zod
- Integración con API Backend
- Componentes reutilizables
- Ejemplos de código completos
- Mejores prácticas

**Ideal para:** Implementación, desarrollo de features, debugging

---

## 🚀 Quick Start

### Instalación
```bash
cd protrack-frontend
yarn install
```

### Configuración
Crear archivo `.env`:
```env
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=tu_api_key
```

### Desarrollo
```bash
yarn dev
# Abrir http://localhost:3000
```

---

## 🏗 Estructura del Proyecto

```
src/
├── app/              # Next.js App Router
│   ├── (dashboard)/ # Admin Dashboard
│   ├── (driver)/    # Portal Conductor
│   └── (client)/    # Cliente
├── modules/          # Módulos funcionales
│   ├── auth/
│   ├── dashboard/
│   ├── driver/
│   ├── client/
│   └── shared/
├── mocks/           # Datos de prueba
├── types/           # TypeScript types
└── lib/             # Configuraciones
```

---

## 🎯 Módulos Principales

### Dashboard (Admin)
- Gestión de órdenes, conductores, vehículos
- Tracking en tiempo real
- Gestión de incidencias
- Administración de usuarios

### Driver (Conductor)
- Vista de órdenes asignadas
- Gestión de paquetes
- Historial de entregas
- Perfil del conductor

### Client (Cliente)
- Búsqueda de pedidos
- Tracking en tiempo real
- Información del conductor
- Timeline del pedido

---

## 🛠 Stack Tecnológico

| Tecnología | Versión | Uso |
|------------|---------|-----|
| Next.js | 15.5.6 | Framework React |
| React | 19.1.0 | Librería UI |
| TypeScript | ^5 | Tipado estático |
| Zustand | ^5.0.8 | Estado global |
| React Query | ^5.90.8 | Cache de datos |
| Tailwind CSS | ^4 | Estilos |
| React Hook Form | ^7.65.0 | Formularios |
| Zod | ^4.1.12 | Validación |

---

## 📝 Rutas Principales

### Admin Dashboard
- `/panel` - Dashboard principal
- `/ordenes` - Gestión de órdenes
- `/conductores` - Gestión de conductores
- `/vehiculos` - Gestión de vehículos
- `/configuracion/usuarios` - Gestión de usuarios

### Portal Conductor
- `/conductor/ordenes` - Órdenes asignadas
- `/conductor/paquetes` - Paquetes
- `/conductor/historial` - Historial

### Cliente
- `/seguimiento` - Búsqueda de pedido
- `/seguimiento/:numero` - Tracking en tiempo real

---

## 👥 Usuarios de Prueba

### Admin
- Email: `admin@test.com`
- Acceso a dashboard completo

### Conductor
- Email: `conductor@test.com`
- Acceso a portal de conductor

### Números de Prueba (Cliente)
- `345` - Orden en camino
- `346` - Orden entregada
- `2347` - Orden pendiente

---

## 📦 Comandos Disponibles

```bash
# Desarrollo
yarn dev

# Compilar
yarn build

# Producción
yarn start

# Linting
yarn lint
```

---

## 🔗 Enlaces Útiles

- [Next.js Documentation](https://nextjs.org/docs)
- [React Query](https://tanstack.com/query/latest)
- [Zustand](https://zustand-demo.pmnd.rs/)
- [Tailwind CSS](https://tailwindcss.com/)
- [React Hook Form](https://react-hook-form.com/)
- [Zod](https://zod.dev/)

---

## 📞 Soporte

Para más información, consultar:
1. [FRONTEND_DOCUMENTATION.md](./FRONTEND_DOCUMENTATION.md) - Documentación general
2. [TECHNICAL_GUIDE.md](./TECHNICAL_GUIDE.md) - Guía técnica
3. Código fuente en `/src`

---

**Proyecto:** Sistema de Logística y Envíos  
**Universidad:** [Tu Universidad]  
**Año:** 2024
