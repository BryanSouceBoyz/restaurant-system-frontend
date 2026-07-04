import type { RestaurantTable, TableActivity, TableArea } from '../features/tables/types/table-types'

const baseCreatedAt = '2026-06-20T12:00:00.000Z'
const baseUpdatedAt = '2026-06-30T18:00:00.000Z'

export const tableAreaSeed: TableArea[] = [
  { id: 'area-salon', name: 'Salón principal', description: 'Mesas centrales para servicio diario.', status: 'active', displayOrder: 1, tableCount: 0, occupiedCount: 0, reservedCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
  { id: 'area-terraza', name: 'Terraza', description: 'Zona abierta para almuerzos y cenas casuales.', status: 'active', displayOrder: 2, tableCount: 0, occupiedCount: 0, reservedCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
  { id: 'area-familiar', name: 'Área familiar', description: 'Mesas amplias para grupos y familias.', status: 'active', displayOrder: 3, tableCount: 0, occupiedCount: 0, reservedCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
  { id: 'area-privada', name: 'Área privada', description: 'Espacio reservado para reuniones y eventos pequeños.', status: 'active', displayOrder: 4, tableCount: 0, occupiedCount: 0, reservedCount: 0, createdAt: baseCreatedAt, updatedAt: baseUpdatedAt },
]

const reservation = (id: string, guestName: string, partySize: number, scheduledAt: string) => ({
  id,
  guestName,
  guestPhone: '+1 809 555 0700',
  partySize,
  scheduledAt,
  notes: 'Reserva operativa registrada desde salón.',
  createdAt: '2026-06-30T13:00:00.000Z',
})

const table = (entry: Omit<RestaurantTable, 'createdAt' | 'updatedAt' | 'activeOrderReferences'> & { activeOrderReferences?: number }): RestaurantTable => ({
  activeOrderReferences: 0,
  createdAt: baseCreatedAt,
  updatedAt: baseUpdatedAt,
  ...entry,
})

export const tableSeed: RestaurantTable[] = [
  table({ id: 'table-m-01', code: 'M-01', name: 'Ventana 1', areaId: 'area-salon', capacity: 2, shape: 'round', status: 'available', displayOrder: 1, notes: 'Buena visibilidad del salón.' }),
  table({ id: 'table-m-02', code: 'M-02', areaId: 'area-salon', capacity: 4, shape: 'square', status: 'occupied', displayOrder: 2, assignedWaiterId: 'waiter-1', currentPartySize: 3, occupiedAt: '2026-07-03T23:50:00.000Z', activeOrderReferences: 2 }),
  table({ id: 'table-m-03', code: 'M-03', areaId: 'area-salon', capacity: 4, shape: 'square', status: 'reserved', displayOrder: 3, assignedWaiterId: 'waiter-2', reservation: reservation('reservation-m-03', 'Laura Castillo', 4, '2026-07-05T00:30:00.000Z') }),
  table({ id: 'table-m-04', code: 'M-04', areaId: 'area-salon', capacity: 6, shape: 'rectangle', status: 'available', displayOrder: 4 }),
  table({ id: 'table-m-05', code: 'M-05', areaId: 'area-salon', capacity: 2, shape: 'round', status: 'cleaning', displayOrder: 5, assignedWaiterId: 'waiter-3', cleaningStartedAt: '2026-07-04T00:10:00.000Z' }),
  table({ id: 'table-m-06', code: 'M-06', areaId: 'area-salon', capacity: 4, shape: 'square', status: 'available', displayOrder: 6 }),
  table({ id: 'table-m-07', code: 'M-07', areaId: 'area-salon', capacity: 4, shape: 'square', status: 'occupied', displayOrder: 7, assignedWaiterId: 'waiter-5', currentPartySize: 2, occupiedAt: '2026-07-04T00:00:00.000Z' }),
  table({ id: 'table-m-08', code: 'M-08', areaId: 'area-salon', capacity: 2, shape: 'round', status: 'outOfService', displayOrder: 8, notes: 'Revisión de estabilidad pendiente.' }),
  table({ id: 'table-t-01', code: 'T-01', areaId: 'area-terraza', capacity: 2, shape: 'round', status: 'available', displayOrder: 1 }),
  table({ id: 'table-t-02', code: 'T-02', areaId: 'area-terraza', capacity: 4, shape: 'square', status: 'reserved', displayOrder: 2, reservation: reservation('reservation-t-02', 'Rafael Peña', 2, '2026-07-05T01:00:00.000Z') }),
  table({ id: 'table-t-03', code: 'T-03', areaId: 'area-terraza', capacity: 4, shape: 'square', status: 'available', displayOrder: 3, assignedWaiterId: 'waiter-7' }),
  table({ id: 'table-t-04', code: 'T-04', areaId: 'area-terraza', capacity: 6, shape: 'rectangle', status: 'available', displayOrder: 4 }),
  table({ id: 'table-f-01', code: 'F-01', areaId: 'area-familiar', capacity: 6, shape: 'rectangle', status: 'occupied', displayOrder: 1, assignedWaiterId: 'waiter-9', currentPartySize: 5, occupiedAt: '2026-07-03T23:35:00.000Z' }),
  table({ id: 'table-f-02', code: 'F-02', areaId: 'area-familiar', capacity: 8, shape: 'rectangle', status: 'available', displayOrder: 2 }),
  table({ id: 'table-f-03', code: 'F-03', areaId: 'area-familiar', capacity: 6, shape: 'rectangle', status: 'available', displayOrder: 3 }),
  table({ id: 'table-f-04', code: 'F-04', areaId: 'area-familiar', capacity: 8, shape: 'rectangle', status: 'available', displayOrder: 4, assignedWaiterId: 'waiter-10' }),
  table({ id: 'table-p-01', code: 'P-01', name: 'Privada Norte', areaId: 'area-privada', capacity: 10, shape: 'rectangle', status: 'available', displayOrder: 1 }),
  table({ id: 'table-p-02', code: 'P-02', name: 'Privada Sur', areaId: 'area-privada', capacity: 12, shape: 'rectangle', status: 'available', displayOrder: 2 }),
]

export const tableActivitySeed: TableActivity[] = tableSeed.flatMap((entry) => [
  {
    id: `${entry.id}-activity-1`,
    tableId: entry.id,
    action: 'created',
    description: `Mesa ${entry.code} incorporada al tablero de salón.`,
    createdAt: entry.createdAt,
  },
  {
    id: `${entry.id}-activity-2`,
    tableId: entry.id,
    action: 'statusChanged',
    description: `Estado inicial: ${entry.status}.`,
    actorUserId: entry.assignedWaiterId,
    createdAt: entry.updatedAt,
  },
])

export const tablesRepositorySeed = {
  areas: tableAreaSeed,
  tables: tableSeed,
  activity: tableActivitySeed,
  nextAreaCounter: tableAreaSeed.length + 1,
  nextTableCounter: tableSeed.length + 1,
  nextActivityCounter: tableActivitySeed.length + 1,
  nextReservationCounter: 3,
}
