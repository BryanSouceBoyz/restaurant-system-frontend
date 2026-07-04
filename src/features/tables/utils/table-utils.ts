import type { UserRole } from '../../../types/auth'
import type {
  RestaurantTable,
  TableArea,
  TablePermissions,
  TableShape,
  TableStats,
  TableStatus,
} from '../types/table-types'

export const tableStatusLabels: Record<TableStatus, string> = {
  available: 'Disponible',
  reserved: 'Reservada',
  occupied: 'Ocupada',
  cleaning: 'En limpieza',
  outOfService: 'Fuera de servicio',
}

export const tableShapeLabels: Record<TableShape, string> = {
  round: 'Redonda',
  square: 'Cuadrada',
  rectangle: 'Rectangular',
}

export const tableStatusOptions = Object.entries(tableStatusLabels).map(([value, label]) => ({
  value: value as TableStatus,
  label,
}))

export const tableShapeOptions = Object.entries(tableShapeLabels).map(([value, label]) => ({
  value: value as TableShape,
  label,
}))

export const getTableStatusBadgeClass = (status: TableStatus) => {
  if (status === 'available') return 'bg-[rgba(21,128,61,0.12)] text-[var(--color-green)] ring-[rgba(21,128,61,0.22)]'
  if (status === 'reserved') return 'bg-[rgba(212,175,55,0.16)] text-[var(--color-gold-dark)] ring-[rgba(212,175,55,0.26)]'
  if (status === 'occupied') return 'bg-[rgba(122,15,46,0.12)] text-[var(--color-burgundy-dark)] ring-[rgba(122,15,46,0.22)]'
  if (status === 'cleaning') return 'bg-[rgba(37,99,235,0.12)] text-blue-700 ring-[rgba(37,99,235,0.22)]'
  return 'bg-[rgba(220,38,38,0.12)] text-[var(--color-red)] ring-[rgba(220,38,38,0.22)]'
}

export const normalizeTableText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, ' ')

export const getAreaName = (areas: TableArea[], areaId: string) =>
  areas.find((area) => area.id === areaId)?.name ?? 'Área no disponible'

export const getWaiterName = (waiters: Array<{ id: string; firstName: string; lastName: string }>, waiterId?: string) => {
  if (!waiterId) return 'Sin mesero asignado'
  const waiter = waiters.find((entry) => entry.id === waiterId)
  return waiter ? `${waiter.firstName} ${waiter.lastName}`.trim() : 'Mesero no disponible'
}

export const calculateTableStats = (tables: RestaurantTable[]): TableStats => {
  const totalTables = tables.length
  const occupiedTables = tables.filter((table) => table.status === 'occupied').length

  return {
    totalTables,
    availableTables: tables.filter((table) => table.status === 'available').length,
    occupiedTables,
    reservedTables: tables.filter((table) => table.status === 'reserved').length,
    cleaningTables: tables.filter((table) => table.status === 'cleaning').length,
    outOfServiceTables: tables.filter((table) => table.status === 'outOfService').length,
    occupancyRate: totalTables === 0 ? 0 : Math.round((occupiedTables / totalTables) * 100),
  }
}

export const tableStatusTransitions: Record<TableStatus, TableStatus[]> = {
  available: ['reserved', 'occupied', 'outOfService'],
  reserved: ['occupied', 'available'],
  occupied: ['cleaning'],
  cleaning: ['available'],
  outOfService: ['available'],
}

export const canTransitionTable = (from: TableStatus, to: TableStatus) =>
  tableStatusTransitions[from].includes(to)

export const getTablePermissions = (role: UserRole | undefined): TablePermissions => ({
  canAccess: role === 'admin' || role === 'manager' || role === 'receptionist' || role === 'waiter',
  canManageStructure: role === 'admin' || role === 'manager',
  canManageAreas: role === 'admin' || role === 'manager',
  canDelete: role === 'admin',
  canReserve: role === 'admin' || role === 'manager' || role === 'receptionist',
  canOccupy: role === 'admin' || role === 'manager' || role === 'receptionist' || role === 'waiter',
  canAssignWaiter: role === 'admin' || role === 'manager' || role === 'receptionist',
  canMarkCleaning: role === 'admin' || role === 'manager' || role === 'waiter',
  canMarkOutOfService: role === 'admin' || role === 'manager',
})

export const getTablesActionDeniedMessage = () => 'Tu rol no permite realizar esta acción en mesas.'

export const getAllowedOperationalActions = (table: RestaurantTable, permissions: TablePermissions) => ({
  canView: permissions.canAccess,
  canEdit: permissions.canManageStructure,
  canReserve: permissions.canReserve && table.status === 'available',
  canOccupy: permissions.canOccupy && (table.status === 'available' || table.status === 'reserved'),
  canCancelReservation: permissions.canReserve && table.status === 'reserved',
  canAssignWaiter: permissions.canAssignWaiter,
  canStartCleaning: permissions.canMarkCleaning && table.status === 'occupied',
  canFinishCleaning: permissions.canMarkCleaning && table.status === 'cleaning',
  canMarkOutOfService: permissions.canMarkOutOfService && table.status === 'available',
  canReactivate: permissions.canMarkOutOfService && table.status === 'outOfService',
  canDelete: permissions.canDelete && (table.status === 'available' || table.status === 'outOfService') && table.activeOrderReferences === 0,
})
