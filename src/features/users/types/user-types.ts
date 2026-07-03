import type { UserRole } from '../../../types/auth'

export const USER_ROLES = ['admin', 'receptionist', 'waiter', 'cook', 'cashier', 'manager'] as const satisfies readonly UserRole[]
export const USER_STATUSES = ['active', 'inactive', 'blocked'] as const

export type UserStatus = (typeof USER_STATUSES)[number]
export type UserSortBy = 'name' | 'role' | 'status' | 'createdAt'
export type SortDirection = 'asc' | 'desc'
export type UserActivityType = 'login' | 'table' | 'order' | 'invoice' | 'status'

export interface UserActivity {
  id: string
  type: UserActivityType
  description: string
  createdAt: string
}

export interface User {
  id: string
  photoUrl?: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: UserRole
  status: UserStatus
  lastAccessAt: string | null
  createdAt: string
  updatedAt: string
  activeOperations: number
  activity: UserActivity[]
}

export interface UsersListParams {
  page: number
  pageSize: number
  search?: string
  role?: UserRole
  status?: UserStatus
  sortBy: UserSortBy
  sortDirection: SortDirection
}

export interface PaginatedUsersResponse {
  items: User[]
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface CreateUserPayload {
  photoUrl?: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: UserRole
  status: UserStatus
  temporaryPassword: string
}

export interface UpdateUserPayload {
  photoUrl?: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: UserRole
  status: UserStatus
}

export interface UpdateUserStatusPayload {
  status: UserStatus
}

export interface UsersStats {
  total: number
  active: number
  blocked: number
  admins: number
  receptionists: number
  waiters: number
  kitchen: number
  cashiers: number
  managers: number
}
