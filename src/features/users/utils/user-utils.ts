import type { UserRole } from '../../../types/auth'
import type { User, UsersStats, UserStatus } from '../types/user-types'

export const roleLabels: Record<UserRole, string> = {
  admin: 'Administrador',
  receptionist: 'Recepcionista',
  waiter: 'Mesero',
  cook: 'Cocinero',
  cashier: 'Cajero',
  manager: 'Gerente',
}

export const statusLabels: Record<UserStatus, string> = {
  active: 'Activo',
  inactive: 'Inactivo',
  blocked: 'Bloqueado',
}

export const roleOptions = Object.entries(roleLabels).map(([value, label]) => ({
  value: value as UserRole,
  label,
}))

export const statusOptions = Object.entries(statusLabels).map(([value, label]) => ({
  value: value as UserStatus,
  label,
}))

export const getUserFullName = (user: Pick<User, 'firstName' | 'lastName'>) =>
  `${user.firstName} ${user.lastName}`.trim()

export const getUserInitials = (user: Pick<User, 'firstName' | 'lastName'>) =>
  `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()

export const formatUserDate = (date: string | null) => {
  if (!date) return 'Sin acceso'

  return new Intl.DateTimeFormat('es-DO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date))
}

export const formatUserDateTime = (date: string | null) => {
  if (!date) return 'Sin acceso'

  return new Intl.DateTimeFormat('es-DO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export const getStatusBadgeClass = (status: UserStatus) => {
  const classes: Record<UserStatus, string> = {
    active: 'bg-[rgba(21,128,61,0.12)] text-[var(--color-green)] ring-[rgba(21,128,61,0.22)]',
    inactive: 'bg-[rgba(217,119,6,0.12)] text-[var(--color-orange)] ring-[rgba(217,119,6,0.24)]',
    blocked: 'bg-[rgba(220,38,38,0.12)] text-[var(--color-red)] ring-[rgba(220,38,38,0.22)]',
  }

  return classes[status]
}

export const getRoleBadgeClass = (role: UserRole) => {
  if (role === 'admin') return 'bg-[rgba(122,15,46,0.12)] text-[var(--color-burgundy-dark)] ring-[rgba(122,15,46,0.22)]'
  if (role === 'manager') return 'bg-[rgba(37,99,235,0.12)] text-[var(--color-blue)] ring-[rgba(37,99,235,0.22)]'

  return 'bg-[rgba(31,31,31,0.06)] text-[var(--color-charcoal)] ring-[rgba(31,31,31,0.1)]'
}

export const calculateUsersStats = (users: User[]): UsersStats => ({
  total: users.length,
  active: users.filter((user) => user.status === 'active').length,
  blocked: users.filter((user) => user.status === 'blocked').length,
  admins: users.filter((user) => user.role === 'admin').length,
  receptionists: users.filter((user) => user.role === 'receptionist').length,
  waiters: users.filter((user) => user.role === 'waiter').length,
  kitchen: users.filter((user) => user.role === 'cook').length,
  cashiers: users.filter((user) => user.role === 'cashier').length,
  managers: users.filter((user) => user.role === 'manager').length,
})

export type UserMutationAction = 'create' | 'edit' | 'activate' | 'deactivate' | 'block' | 'unblock' | 'delete'

interface CanMutateUserArgs {
  actorRole: UserRole | undefined
  sessionUserId: string | undefined
  action: UserMutationAction
  targetUser?: User
  users: User[]
}

export const canMutateUser = ({ actorRole, sessionUserId, action, targetUser, users }: CanMutateUserArgs) => {
  if (actorRole !== 'admin') {
    return { allowed: false, reason: 'Tu rol solo permite consultar usuarios.' }
  }

  if (!targetUser) {
    return { allowed: true, reason: '' }
  }

  const selfProtectedActions: UserMutationAction[] = ['deactivate', 'block', 'delete']
  if (sessionUserId === targetUser.id && selfProtectedActions.includes(action)) {
    return {
      allowed: false,
      reason: action === 'delete' ? 'No puedes eliminar tu propia cuenta.' : 'No puedes aplicar esta acción sobre tu propio usuario.',
    }
  }

  const adminProtectedActions: UserMutationAction[] = ['deactivate', 'block', 'delete']
  const activeAdmins = users.filter((user) => user.role === 'admin' && user.status === 'active')
  if (targetUser.role === 'admin' && targetUser.status === 'active' && adminProtectedActions.includes(action) && activeAdmins.length <= 1) {
    return {
      allowed: false,
      reason: action === 'delete' ? 'No puedes eliminar al último administrador activo del sistema.' : 'Debe quedar al menos un administrador activo en el sistema.',
    }
  }

  if (action === 'delete' && targetUser.activeOperations > 0) {
    return { allowed: false, reason: 'Este usuario tiene operaciones activas. Finalízalas o reasígnalas antes de eliminarlo.' }
  }

  return { allowed: true, reason: '' }
}

export const hasActiveUserFilters = (search: string, role: string, status: string) =>
  search.trim().length > 0 || role !== 'all' || status !== 'all'
