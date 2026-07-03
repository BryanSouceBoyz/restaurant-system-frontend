import type { AppNotification, NotificationViewModel } from './notification-types'
import type { UserRole } from '../../types/auth'

const readNotificationsStorageKey = 'restaurant-system-read-notifications'

const notificationsSeed: AppNotification[] = [
  {
    id: 'notif-kitchen-queue',
    title: 'Pedido pendiente en cocina',
    description: 'La mesa 8 espera preparacion desde hace 12 minutos.',
    createdAt: '2026-07-01T19:45:00.000Z',
    type: 'kitchen',
    priority: 'high',
    to: '/cocina',
    roles: ['admin', 'cook'],
  },
  {
    id: 'notif-table-release',
    title: 'Mesa proxima a liberar',
    description: 'La mesa 4 esta cerrando consumo y quedara disponible.',
    createdAt: '2026-07-01T19:30:00.000Z',
    type: 'table',
    to: '/mesas',
    roles: ['admin', 'receptionist', 'waiter'],
  },
  {
    id: 'notif-payment',
    title: 'Pago registrado',
    description: 'Se registro un pago con tarjeta por la orden #1842.',
    createdAt: '2026-07-01T18:55:00.000Z',
    type: 'payment',
    to: '/facturacion',
    roles: ['admin', 'cashier', 'manager'],
  },
  {
    id: 'notif-user-status',
    title: 'Usuario actualizado',
    description: 'Un miembro del equipo cambio de estado en Gestion de Usuarios.',
    createdAt: '2026-07-01T18:10:00.000Z',
    type: 'user',
    to: '/usuarios',
    roles: ['admin', 'manager'],
  },
  {
    id: 'notif-ops',
    title: 'Aviso operativo',
    description: 'Revisa el cierre parcial antes del cambio de turno.',
    createdAt: '2026-07-01T17:45:00.000Z',
    type: 'operation',
    priority: 'normal',
    to: '/dashboard',
    roles: ['admin', 'manager'],
  },
]

const hasLocalStorage = () => typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'

const readStoredNotificationIds = () => {
  if (!hasLocalStorage()) return new Set<string>()

  try {
    const parsed = JSON.parse(window.localStorage.getItem(readNotificationsStorageKey) ?? '[]') as unknown
    if (!Array.isArray(parsed)) return new Set<string>()

    return new Set(parsed.filter((value): value is string => typeof value === 'string'))
  } catch {
    return new Set<string>()
  }
}

const writeStoredNotificationIds = (ids: Set<string>) => {
  if (!hasLocalStorage()) return
  window.localStorage.setItem(readNotificationsStorageKey, JSON.stringify([...ids]))
}

export const getNotificationsForRole = (role: UserRole | undefined): NotificationViewModel[] => {
  const readIds = readStoredNotificationIds()

  return notificationsSeed
    .filter((notification) => Boolean(role && notification.roles.includes(role)))
    .map((notification) => ({
      ...notification,
      read: readIds.has(notification.id),
    }))
}

export const markNotificationAsRead = (id: string) => {
  const readIds = readStoredNotificationIds()
  readIds.add(id)
  writeStoredNotificationIds(readIds)
}

export const markAllNotificationsAsRead = (ids: string[]) => {
  const readIds = readStoredNotificationIds()
  ids.forEach((id) => readIds.add(id))
  writeStoredNotificationIds(readIds)
}

export const clearReadNotificationsForTests = () => {
  if (hasLocalStorage()) window.localStorage.removeItem(readNotificationsStorageKey)
}
