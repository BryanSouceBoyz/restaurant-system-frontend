import type { UserRole } from '../../../types/auth'

export const ORDER_STATUSES = ['draft', 'sent', 'preparing', 'ready', 'served', 'cancelled'] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]
export type OrderSortBy = 'code' | 'createdAt' | 'updatedAt' | 'status' | 'total'
export type OrderSortDirection = 'asc' | 'desc'

export interface OrderLine {
  id: string
  menuItemId: string
  itemName: string
  unitPrice: number
  quantity: number
  notes?: string
  lineTotal: number
}

export interface OrderActivity {
  id: string
  action: 'created' | 'updated' | 'statusChanged'
  description: string
  actorUserId?: string
  createdAt: string
}

export interface RestaurantOrder {
  id: string
  code: string
  tableId: string
  waiterId: string
  guestName?: string
  notes?: string
  status: OrderStatus
  items: OrderLine[]
  subtotal: number
  total: number
  createdAt: string
  updatedAt: string
  sentAt?: string
  servedAt?: string
  cancelledAt?: string
  activity: OrderActivity[]
}

export interface OrderLineInput {
  menuItemId: string
  quantity: number
  notes?: string
}

export interface CreateOrderPayload {
  tableId: string
  waiterId: string
  guestName?: string
  notes?: string
  items: OrderLineInput[]
}

export type UpdateOrderPayload = CreateOrderPayload

export interface UpdateOrderStatusPayload {
  status: OrderStatus
  actorUserId?: string
}

export interface OrdersListParams {
  search?: string
  status?: OrderStatus
  tableId?: string
  waiterId?: string
  sortBy: OrderSortBy
  sortDirection: OrderSortDirection
}

export interface OrdersListResponse {
  items: RestaurantOrder[]
  totalItems: number
}

export interface OrderStats {
  totalOrders: number
  activeOrders: number
  readyOrders: number
  servedOrders: number
  activeValue: number
}

export interface OrderPermissions {
  canAccess: boolean
  canCreate: boolean
  canEditDraft: boolean
  canCancel: boolean
  canSend: boolean
  canAdvancePreparation: boolean
  canServe: boolean
}

export type OrdersAllowedRole = Extract<UserRole, 'admin' | 'waiter'>
