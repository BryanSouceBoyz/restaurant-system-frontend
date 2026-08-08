import type { UserRole } from '../../../types/auth'
import type { OrderPermissions, OrderStats, OrderStatus, RestaurantOrder } from '../types/order-types'

export const orderStatusLabels: Record<OrderStatus, string> = {
  draft: 'Borrador',
  sent: 'Enviado',
  preparing: 'En preparación',
  ready: 'Listo',
  served: 'Servido',
  cancelled: 'Cancelado',
}

export const orderStatusOptions = Object.entries(orderStatusLabels).map(([value, label]) => ({
  value: value as OrderStatus,
  label,
}))

export const activeOrderStatuses: OrderStatus[] = ['draft', 'sent', 'preparing', 'ready']

export const isActiveOrder = (status: OrderStatus) => activeOrderStatuses.includes(status)

export const orderStatusTransitions: Record<OrderStatus, OrderStatus[]> = {
  draft: ['sent', 'cancelled'],
  sent: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['served'],
  served: [],
  cancelled: [],
}

export const canTransitionOrder = (from: OrderStatus, to: OrderStatus) => orderStatusTransitions[from].includes(to)

export const getOrderPermissions = (role: UserRole | undefined): OrderPermissions => ({
  canAccess: role === 'admin' || role === 'waiter',
  canCreate: role === 'admin' || role === 'waiter',
  canEditDraft: role === 'admin' || role === 'waiter',
  canCancel: role === 'admin' || role === 'waiter',
  canSend: role === 'admin' || role === 'waiter',
  canAdvancePreparation: role === 'admin',
  canServe: role === 'admin' || role === 'waiter',
})

export const getOrderStatusBadgeClass = (status: OrderStatus) => {
  if (status === 'draft') return 'bg-[rgba(107,114,128,0.12)] text-[var(--color-gray-medium)] ring-[rgba(107,114,128,0.22)]'
  if (status === 'sent') return 'bg-[rgba(37,99,235,0.12)] text-[var(--color-blue)] ring-[rgba(37,99,235,0.22)]'
  if (status === 'preparing') return 'bg-[rgba(217,119,6,0.12)] text-[var(--color-orange)] ring-[rgba(217,119,6,0.24)]'
  if (status === 'ready') return 'bg-[rgba(21,128,61,0.12)] text-[var(--color-green)] ring-[rgba(21,128,61,0.22)]'
  if (status === 'served') return 'bg-[rgba(122,15,46,0.12)] text-[var(--color-burgundy-dark)] ring-[rgba(122,15,46,0.22)]'
  return 'bg-[rgba(220,38,38,0.12)] text-[var(--color-red)] ring-[rgba(220,38,38,0.22)]'
}

export const formatOrderPrice = (value: number) =>
  `RD$ ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}`

export const formatOrderDateTime = (value: string) =>
  new Intl.DateTimeFormat('es-DO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))

export const normalizeOrderText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, ' ')

export const calculateOrderStats = (orders: RestaurantOrder[]): OrderStats => ({
  totalOrders: orders.length,
  activeOrders: orders.filter((order) => isActiveOrder(order.status)).length,
  readyOrders: orders.filter((order) => order.status === 'ready').length,
  servedOrders: orders.filter((order) => order.status === 'served').length,
  activeValue: orders.filter((order) => isActiveOrder(order.status)).reduce((total, order) => total + order.total, 0),
})

export const getOrderActionDeniedMessage = () => 'Tu rol no permite realizar esta acción en pedidos.'
