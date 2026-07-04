import type { UserRole } from '../types/auth'

export interface AppRouteCatalogItem {
  label: string
  to: string
  roles: UserRole[]
  keywords: string[]
}

export const appRouteCatalog: AppRouteCatalogItem[] = [
  { label: 'Dashboard', to: '/dashboard', roles: ['admin', 'manager'], keywords: ['inicio', 'panel', 'control'] },
  { label: 'Usuarios', to: '/usuarios', roles: ['admin', 'manager'], keywords: ['gestion de usuarios', 'personal', 'roles', 'permisos'] },
  { label: 'Menú', to: '/menu', roles: ['admin', 'manager'], keywords: ['menu', 'platos', 'productos'] },
  { label: 'Mesas', to: '/mesas', roles: ['admin', 'manager', 'receptionist', 'waiter'], keywords: ['salon', 'salón', 'reservas', 'areas', 'áreas', 'meseros'] },
  { label: 'Pedidos', to: '/pedidos', roles: ['admin', 'waiter'], keywords: ['ordenes', 'comandas'] },
  { label: 'Cocina', to: '/cocina', roles: ['admin', 'cook'], keywords: ['preparacion', 'cola'] },
  { label: 'Facturación', to: '/facturacion', roles: ['admin', 'cashier'], keywords: ['facturacion', 'pagos', 'caja'] },
  { label: 'Consultas generales', to: '/reportes', roles: ['admin', 'manager'], keywords: ['reportes', 'consultas', 'analitica'] },
]

export const canAccessRoute = (role: UserRole | undefined, route: AppRouteCatalogItem) =>
  Boolean(role && route.roles.includes(role))
