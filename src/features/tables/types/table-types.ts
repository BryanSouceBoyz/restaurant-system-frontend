import type { UserRole } from '../../../types/auth'

export const TABLE_AREA_STATUSES = ['active', 'inactive'] as const
export const TABLE_STATUSES = ['available', 'reserved', 'occupied', 'cleaning', 'outOfService'] as const
export const TABLE_SHAPES = ['round', 'square', 'rectangle'] as const

export type TableAreaStatus = (typeof TABLE_AREA_STATUSES)[number]
export type TableStatus = (typeof TABLE_STATUSES)[number]
export type TableShape = (typeof TABLE_SHAPES)[number]
export type TableSortBy = 'code' | 'area' | 'capacity' | 'status' | 'displayOrder' | 'updatedAt'
export type TableSortDirection = 'asc' | 'desc'
export type TableActivityAction =
  | 'created'
  | 'updated'
  | 'statusChanged'
  | 'reserved'
  | 'reservationCancelled'
  | 'occupied'
  | 'waiterAssigned'
  | 'cleaningStarted'
  | 'cleaningFinished'
  | 'outOfService'
  | 'deleted'

export interface TableArea {
  id: string
  name: string
  description?: string
  status: TableAreaStatus
  displayOrder: number
  tableCount: number
  occupiedCount: number
  reservedCount: number
  createdAt: string
  updatedAt: string
}

export interface TableReservation {
  id: string
  guestName: string
  guestPhone: string
  partySize: number
  scheduledAt: string
  notes?: string
  createdAt: string
}

export interface RestaurantTable {
  id: string
  code: string
  name?: string
  areaId: string
  capacity: number
  shape: TableShape
  status: TableStatus
  displayOrder: number
  assignedWaiterId?: string
  currentPartySize?: number
  activeOrderReferences: number
  notes?: string
  reservation?: TableReservation
  occupiedAt?: string
  cleaningStartedAt?: string
  createdAt: string
  updatedAt: string
}

export interface TableActivity {
  id: string
  tableId: string
  action: TableActivityAction
  description: string
  actorUserId?: string
  createdAt: string
}

export interface TablesListParams {
  search?: string
  areaId?: string
  status?: TableStatus
  capacity?: number
  assignedWaiterId?: string
  sortBy: TableSortBy
  sortDirection: TableSortDirection
}

export interface TablesListResponse {
  items: RestaurantTable[]
  totalItems: number
}

export interface CreateTablePayload {
  code: string
  name?: string
  areaId: string
  capacity: number
  shape: TableShape
  status: TableStatus
  notes?: string
  displayOrder?: number
}

export type UpdateTablePayload = CreateTablePayload

export interface UpdateTableStatusPayload {
  status: TableStatus
}

export interface AssignWaiterPayload {
  waiterId?: string
}

export interface OccupyTablePayload {
  partySize: number
  assignedWaiterId?: string
  guestName?: string
  notes?: string
}

export interface ReserveTablePayload {
  guestName: string
  guestPhone: string
  partySize: number
  scheduledAt: string
  notes?: string
}

export interface CreateTableAreaPayload {
  name: string
  description?: string
  status: TableAreaStatus
}

export type UpdateTableAreaPayload = CreateTableAreaPayload

export interface UpdateTableAreaStatusPayload {
  status: TableAreaStatus
}

export interface ReorderTableAreasPayload {
  orderedIds: string[]
}

export interface TableStats {
  totalTables: number
  availableTables: number
  occupiedTables: number
  reservedTables: number
  cleaningTables: number
  outOfServiceTables: number
  occupancyRate: number
}

export interface TablePermissions {
  canAccess: boolean
  canManageStructure: boolean
  canManageAreas: boolean
  canDelete: boolean
  canReserve: boolean
  canOccupy: boolean
  canAssignWaiter: boolean
  canMarkCleaning: boolean
  canMarkOutOfService: boolean
}

export type TablesAllowedRole = Extract<UserRole, 'admin' | 'manager' | 'receptionist' | 'waiter'>
