import { http, HttpResponse } from 'msw'
import type { HttpResponseResolver } from 'msw'
import type { User } from '../features/users/types/user-types'
import { getMockUsersCache } from './mock-users-repository'
import type {
  AssignWaiterPayload,
  CreateTableAreaPayload,
  CreateTablePayload,
  OccupyTablePayload,
  ReorderTableAreasPayload,
  ReserveTablePayload,
  RestaurantTable,
  TableActivity,
  TableArea,
  TablesListParams,
  TableSortBy,
  TableSortDirection,
  TableStatus,
  UpdateTableAreaPayload,
  UpdateTableAreaStatusPayload,
  UpdateTablePayload,
  UpdateTableStatusPayload,
} from '../features/tables/types/table-types'
import { TABLE_STATUSES } from '../features/tables/types/table-types'
import { calculateTableStats, canTransitionTable, normalizeTableText } from '../features/tables/utils/table-utils'
import { tablesRepositorySeed } from './tables-seed'
import {
  ensureMockTablesRepository,
  getMockTableActivityCache,
  getMockTableAreasCache,
  getMockTablesCache,
  getNextTableActivityCounterCache,
  getNextTableAreaCounterCache,
  getNextTableCounterCache,
  getNextTableReservationCounterCache,
  reloadMockTablesRepository,
  replaceMockTablesRepositoryState,
  resetMockTablesRepository,
} from './mock-tables-repository'

let areasData: TableArea[] = []
let tablesData: RestaurantTable[] = []
let activityData: TableActivity[] = []
let nextAreaCounter = tablesRepositorySeed.nextAreaCounter
let nextTableCounter = tablesRepositorySeed.nextTableCounter
let nextActivityCounter = tablesRepositorySeed.nextActivityCounter
let nextReservationCounter = tablesRepositorySeed.nextReservationCounter

const getMockFailureMessage = (error: unknown) => {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return 'No se pudo guardar el estado mock de mesas porque IndexedDB no tiene espacio suficiente.'
  }

  if (error instanceof Error && (error.name === 'NotFoundError' || /object store/iu.test(error.message))) {
    return 'La base mock de mesas tenía una estructura anterior. Recarga la página e inténtalo nuevamente.'
  }

  return 'No se pudo completar la operación mock de mesas.'
}

const withTablesMockErrorResponse = (resolver: HttpResponseResolver): HttpResponseResolver => async (info) => {
  try {
    return await resolver(info)
  } catch (error) {
    return HttpResponse.json({ message: getMockFailureMessage(error) }, { status: 500 })
  }
}

const cloneAreas = (areas: TableArea[]) => areas.map((area) => ({ ...area }))
const cloneTables = (tables: RestaurantTable[]) => tables.map((table) => ({
  ...table,
  reservation: table.reservation ? { ...table.reservation } : undefined,
}))
const cloneActivity = (activity: TableActivity[]) => activity.map((entry) => ({ ...entry }))

const withAreaCounts = (areas: TableArea[]) => (
  areas.map((area) => {
    const areaTables = tablesData.filter((table) => table.areaId === area.id)
    return {
      ...area,
      tableCount: areaTables.length,
      occupiedCount: areaTables.filter((table) => table.status === 'occupied').length,
      reservedCount: areaTables.filter((table) => table.status === 'reserved').length,
    }
  })
)

const syncTablesCacheFromRepository = () => {
  tablesData = cloneTables(getMockTablesCache())
  areasData = withAreaCounts(cloneAreas(getMockTableAreasCache()))
  activityData = cloneActivity(getMockTableActivityCache())
  nextAreaCounter = getNextTableAreaCounterCache()
  nextTableCounter = getNextTableCounterCache()
  nextActivityCounter = getNextTableActivityCounterCache()
  nextReservationCounter = getNextTableReservationCounterCache()
}

const ensureMockTablesData = async () => {
  await ensureMockTablesRepository(tablesRepositorySeed)
  syncTablesCacheFromRepository()
}

const persistMockTablesData = async () => {
  const areas = withAreaCounts(areasData)
  await replaceMockTablesRepositoryState({
    areas,
    tables: tablesData,
    activity: activityData,
    nextAreaCounter,
    nextTableCounter,
    nextActivityCounter,
    nextReservationCounter,
  })
  syncTablesCacheFromRepository()
}

export const resetMockTablesData = async () => {
  await resetMockTablesRepository(tablesRepositorySeed)
  syncTablesCacheFromRepository()
}

export const reloadMockTablesData = async () => {
  await reloadMockTablesRepository(tablesRepositorySeed)
  syncTablesCacheFromRepository()
}

export const getMockTableAreasSnapshot = () => withAreaCounts(cloneAreas(areasData))
export const getMockTablesSnapshot = () => cloneTables(tablesData)
export const getMockTableActivitySnapshot = () => cloneActivity(activityData)

const getQueryNumber = (value: string | null, fallback: number) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

const isTableStatus = (value: string | null): value is TableStatus => (
  Boolean(value && TABLE_STATUSES.includes(value as TableStatus))
)

const isSortBy = (value: string | null): value is TableSortBy => (
  value === 'code' ||
  value === 'area' ||
  value === 'capacity' ||
  value === 'status' ||
  value === 'displayOrder' ||
  value === 'updatedAt'
)

const isSortDirection = (value: string | null): value is TableSortDirection => value === 'asc' || value === 'desc'

const isAreaStatus = (value: string): value is TableArea['status'] => value === 'active' || value === 'inactive'

const getAreaName = (areaId: string) => areasData.find((area) => area.id === areaId)?.name ?? ''

const getActiveWaiters = () => (
  getMockUsersCache().filter((user: User) => user.role === 'waiter' && user.status === 'active')
)

const isActiveWaiter = (waiterId?: string) => {
  if (!waiterId) return true
  return getActiveWaiters().some((user) => user.id === waiterId)
}

const hasDuplicateAreaName = (name: string, currentId?: string) => {
  const normalizedName = normalizeTableText(name)
  return areasData.some((area) => normalizeTableText(area.name) === normalizedName && area.id !== currentId)
}

const hasDuplicateTableCode = (code: string, currentId?: string) => {
  const normalizedCode = normalizeTableText(code)
  return tablesData.some((table) => normalizeTableText(table.code) === normalizedCode && table.id !== currentId)
}

const createActivity = (tableId: string, action: TableActivity['action'], description: string, actorUserId?: string) => {
  const activity: TableActivity = {
    id: `table-activity-${nextActivityCounter}`,
    tableId,
    action,
    description,
    actorUserId,
    createdAt: new Date().toISOString(),
  }
  nextActivityCounter += 1
  activityData = [activity, ...activityData]
}

const getListParams = (url: URL): TablesListParams => ({
  search: url.searchParams.get('search')?.trim() || undefined,
  areaId: url.searchParams.get('areaId') || undefined,
  status: isTableStatus(url.searchParams.get('status')) ? url.searchParams.get('status') as TableStatus : undefined,
  capacity: url.searchParams.get('capacity') ? getQueryNumber(url.searchParams.get('capacity'), 0) : undefined,
  assignedWaiterId: url.searchParams.get('assignedWaiterId') || undefined,
  sortBy: isSortBy(url.searchParams.get('sortBy')) ? url.searchParams.get('sortBy') as TableSortBy : 'displayOrder',
  sortDirection: isSortDirection(url.searchParams.get('sortDirection')) ? url.searchParams.get('sortDirection') as TableSortDirection : 'asc',
})

const filterTables = (params: TablesListParams) => (
  tablesData.filter((table) => {
    const search = normalizeTableText(params.search ?? '')
    const matchesSearch = search
      ? [table.code, table.name ?? '', getAreaName(table.areaId), table.reservation?.guestName ?? ''].some((value) => normalizeTableText(value).includes(search))
      : true
    const matchesArea = params.areaId ? table.areaId === params.areaId : true
    const matchesStatus = params.status ? table.status === params.status : true
    const matchesCapacity = params.capacity ? table.capacity >= params.capacity : true
    const matchesWaiter = params.assignedWaiterId ? table.assignedWaiterId === params.assignedWaiterId : true

    return matchesSearch && matchesArea && matchesStatus && matchesCapacity && matchesWaiter
  })
)

const sortTables = (tables: RestaurantTable[], sortBy: TableSortBy, direction: TableSortDirection) => {
  const multiplier = direction === 'asc' ? 1 : -1

  return [...tables].sort((first, second) => {
    if (sortBy === 'code') return first.code.localeCompare(second.code, 'es') * multiplier
    if (sortBy === 'area') return getAreaName(first.areaId).localeCompare(getAreaName(second.areaId), 'es') * multiplier
    if (sortBy === 'capacity') return (first.capacity - second.capacity) * multiplier
    if (sortBy === 'status') return first.status.localeCompare(second.status) * multiplier
    if (sortBy === 'updatedAt') return (new Date(first.updatedAt).getTime() - new Date(second.updatedAt).getTime()) * multiplier
    const areaComparison = getAreaName(first.areaId).localeCompare(getAreaName(second.areaId), 'es')
    return areaComparison === 0 ? (first.displayOrder - second.displayOrder) * multiplier : areaComparison * multiplier
  })
}

const validateTablePayload = (body: CreateTablePayload | UpdateTablePayload, currentId?: string, currentPartySize?: number) => {
  const area = areasData.find((entry) => entry.id === body.areaId)

  if (!area || area.status !== 'active') return 'Selecciona un área activa.'
  if (hasDuplicateTableCode(body.code, currentId)) return 'Ya existe una mesa con ese código.'
  if (body.capacity < 1 || body.capacity > 20) return 'La capacidad debe estar entre 1 y 20.'
  if (currentPartySize && body.capacity < currentPartySize) return 'La capacidad no puede ser menor que el grupo sentado.'

  return ''
}

const ensureTable = (id: string) => tablesData.find((entry) => entry.id === id)

const updateTableData = (updatedTable: RestaurantTable) => {
  tablesData = tablesData.map((entry) => (entry.id === updatedTable.id ? updatedTable : entry))
}

export const tableHandlers = [
  http.get('/api/tables/areas', withTablesMockErrorResponse(async () => {
    await ensureMockTablesData()
    return HttpResponse.json(withAreaCounts(areasData).sort((first, second) => first.displayOrder - second.displayOrder))
  })),

  http.post('/api/tables/areas', withTablesMockErrorResponse(async ({ request }) => {
    await ensureMockTablesData()
    const body = await request.json() as CreateTableAreaPayload

    if (hasDuplicateAreaName(body.name)) {
      return HttpResponse.json({ message: 'Ya existe un área con ese nombre.' }, { status: 409 })
    }

    const now = new Date().toISOString()
    const area: TableArea = {
      id: `area-${nextAreaCounter}`,
      name: body.name.trim(),
      description: body.description?.trim() || undefined,
      status: body.status,
      displayOrder: areasData.length + 1,
      tableCount: 0,
      occupiedCount: 0,
      reservedCount: 0,
      createdAt: now,
      updatedAt: now,
    }
    nextAreaCounter += 1
    areasData = [...areasData, area]
    await persistMockTablesData()
    return HttpResponse.json(area, { status: 201 })
  })),

  http.put('/api/tables/areas/:id', withTablesMockErrorResponse(async ({ params, request }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateTableAreaPayload
    const area = areasData.find((entry) => entry.id === id)

    if (!area) return HttpResponse.json({ message: 'Área no encontrada.' }, { status: 404 })
    if (hasDuplicateAreaName(body.name, id)) return HttpResponse.json({ message: 'Ya existe un área con ese nombre.' }, { status: 409 })

    const updatedArea = {
      ...area,
      name: body.name.trim(),
      description: body.description?.trim() || undefined,
      status: body.status,
      updatedAt: new Date().toISOString(),
    }
    areasData = areasData.map((entry) => (entry.id === id ? updatedArea : entry))
    await persistMockTablesData()
    return HttpResponse.json(updatedArea)
  })),

  http.patch('/api/tables/areas/:id/status', withTablesMockErrorResponse(async ({ params, request }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateTableAreaStatusPayload
    const area = areasData.find((entry) => entry.id === id)

    if (!area) return HttpResponse.json({ message: 'Área no encontrada.' }, { status: 404 })
    if (!isAreaStatus(body.status)) return HttpResponse.json({ message: 'Estado de área no válido.' }, { status: 400 })
    if (body.status === 'inactive' && tablesData.some((table) => table.areaId === id && (table.status === 'occupied' || table.status === 'reserved'))) {
      return HttpResponse.json({ message: 'No puedes desactivar un área con mesas ocupadas o reservadas.' }, { status: 409 })
    }

    const updatedArea = { ...area, status: body.status, updatedAt: new Date().toISOString() }
    areasData = areasData.map((entry) => (entry.id === id ? updatedArea : entry))
    await persistMockTablesData()
    return HttpResponse.json(updatedArea)
  })),

  http.patch('/api/tables/areas/reorder', withTablesMockErrorResponse(async ({ request }) => {
    await ensureMockTablesData()
    const body = await request.json() as ReorderTableAreasPayload
    const areaById = new Map(areasData.map((area) => [area.id, area]))

    if (body.orderedIds.length !== areasData.length || body.orderedIds.some((id) => !areaById.has(id))) {
      return HttpResponse.json({ message: 'El orden enviado no coincide con las áreas actuales.' }, { status: 400 })
    }

    areasData = body.orderedIds.map((id, index) => ({
      ...areaById.get(id) as TableArea,
      displayOrder: index + 1,
      updatedAt: new Date().toISOString(),
    }))
    await persistMockTablesData()
    return HttpResponse.json(withAreaCounts(areasData))
  })),

  http.delete('/api/tables/areas/:id', withTablesMockErrorResponse(async ({ params }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const area = areasData.find((entry) => entry.id === id)

    if (!area) return HttpResponse.json({ message: 'Área no encontrada.' }, { status: 404 })
    if (tablesData.some((table) => table.areaId === id)) {
      return HttpResponse.json({ message: 'No puedes eliminar un área que contiene mesas. Mueve o elimina sus mesas primero.' }, { status: 409 })
    }

    areasData = areasData
      .filter((entry) => entry.id !== id)
      .map((entry, index) => ({ ...entry, displayOrder: index + 1 }))
    await persistMockTablesData()
    return new HttpResponse(null, { status: 204 })
  })),

  http.get('/api/tables/stats', withTablesMockErrorResponse(async () => {
    await ensureMockTablesData()
    return HttpResponse.json(calculateTableStats(tablesData))
  })),

  http.get('/api/tables/:id/activity', withTablesMockErrorResponse(async ({ params }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    return HttpResponse.json(activityData.filter((activity) => activity.tableId === id).sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()))
  })),

  http.get('/api/tables', withTablesMockErrorResponse(async ({ request }) => {
    await ensureMockTablesData()
    const params = getListParams(new URL(request.url))
    const filteredTables = filterTables(params)
    const sortedTables = sortTables(filteredTables, params.sortBy, params.sortDirection)
    return HttpResponse.json({ items: sortedTables, totalItems: sortedTables.length })
  })),

  http.post('/api/tables', withTablesMockErrorResponse(async ({ request }) => {
    await ensureMockTablesData()
    const body = await request.json() as CreateTablePayload
    const validationMessage = validateTablePayload(body)

    if (validationMessage) return HttpResponse.json({ message: validationMessage }, { status: 400 })

    const now = new Date().toISOString()
    const table: RestaurantTable = {
      id: `table-${nextTableCounter}`,
      code: body.code.trim().toUpperCase(),
      name: body.name?.trim() || undefined,
      areaId: body.areaId,
      capacity: body.capacity,
      shape: body.shape,
      status: body.status,
      displayOrder: body.displayOrder ?? tablesData.filter((entry) => entry.areaId === body.areaId).length + 1,
      activeOrderReferences: 0,
      notes: body.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
    }
    nextTableCounter += 1
    tablesData = [...tablesData, table]
    createActivity(table.id, 'created', `Mesa ${table.code} creada desde Gestión de Mesas.`)
    await persistMockTablesData()
    return HttpResponse.json(table, { status: 201 })
  })),

  http.get('/api/tables/:id', withTablesMockErrorResponse(async ({ params }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })

    return HttpResponse.json(table)
  })),

  http.put('/api/tables/:id', withTablesMockErrorResponse(async ({ params, request }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateTablePayload
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })

    const validationMessage = validateTablePayload(body, id, table.currentPartySize)
    if (validationMessage) return HttpResponse.json({ message: validationMessage }, { status: 400 })

    const updatedTable: RestaurantTable = {
      ...table,
      code: body.code.trim().toUpperCase(),
      name: body.name?.trim() || undefined,
      areaId: body.areaId,
      capacity: body.capacity,
      shape: body.shape,
      status: body.status,
      notes: body.notes?.trim() || undefined,
      displayOrder: body.displayOrder ?? table.displayOrder,
      updatedAt: new Date().toISOString(),
    }
    updateTableData(updatedTable)
    createActivity(id, 'updated', `Mesa ${updatedTable.code} actualizada.`)
    await persistMockTablesData()
    return HttpResponse.json(updatedTable)
  })),

  http.patch('/api/tables/:id/status', withTablesMockErrorResponse(async ({ params, request }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateTableStatusPayload
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })
    if (!isTableStatus(body.status)) return HttpResponse.json({ message: 'Estado de mesa no válido.' }, { status: 400 })
    if (!canTransitionTable(table.status, body.status)) return HttpResponse.json({ message: 'Transición de mesa no permitida.' }, { status: 409 })
    if (table.activeOrderReferences > 0 && (body.status === 'available' || body.status === 'cleaning')) {
      return HttpResponse.json({ message: 'Esta mesa tiene pedidos activos. Finaliza o transfiere los pedidos antes de liberarla.' }, { status: 409 })
    }

    const updatedTable: RestaurantTable = {
      ...table,
      status: body.status,
      reservation: body.status === 'available' ? undefined : table.reservation,
      currentPartySize: body.status === 'available' || body.status === 'outOfService' ? undefined : table.currentPartySize,
      occupiedAt: body.status === 'available' || body.status === 'outOfService' ? undefined : table.occupiedAt,
      cleaningStartedAt: body.status === 'available' ? undefined : table.cleaningStartedAt,
      updatedAt: new Date().toISOString(),
    }
    updateTableData(updatedTable)
    createActivity(id, body.status === 'outOfService' ? 'outOfService' : 'statusChanged', `Estado cambiado a ${body.status}.`)
    await persistMockTablesData()
    return HttpResponse.json(updatedTable)
  })),

  http.patch('/api/tables/:id/assign-waiter', withTablesMockErrorResponse(async ({ params, request }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const body = await request.json() as AssignWaiterPayload
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })
    if (!isActiveWaiter(body.waiterId)) return HttpResponse.json({ message: 'Selecciona un mesero activo.' }, { status: 400 })

    const updatedTable = { ...table, assignedWaiterId: body.waiterId || undefined, updatedAt: new Date().toISOString() }
    updateTableData(updatedTable)
    createActivity(id, 'waiterAssigned', body.waiterId ? 'Mesero asignado correctamente.' : 'Asignación de mesero retirada.', body.waiterId)
    await persistMockTablesData()
    return HttpResponse.json(updatedTable)
  })),

  http.post('/api/tables/:id/reserve', withTablesMockErrorResponse(async ({ params, request }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const body = await request.json() as ReserveTablePayload
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })
    if (table.status !== 'available') return HttpResponse.json({ message: 'Solo puedes reservar una mesa disponible.' }, { status: 409 })
    if (body.partySize > table.capacity) return HttpResponse.json({ message: `La mesa admite hasta ${table.capacity} personas.` }, { status: 400 })
    if (new Date(body.scheduledAt) <= new Date()) return HttpResponse.json({ message: 'La reserva debe ser para una fecha futura.' }, { status: 400 })

    const reservation = {
      id: `reservation-${nextReservationCounter}`,
      guestName: body.guestName.trim(),
      guestPhone: body.guestPhone.trim(),
      partySize: body.partySize,
      scheduledAt: body.scheduledAt,
      notes: body.notes?.trim() || undefined,
      createdAt: new Date().toISOString(),
    }
    nextReservationCounter += 1
    const updatedTable = { ...table, status: 'reserved' as const, reservation, updatedAt: new Date().toISOString() }
    updateTableData(updatedTable)
    createActivity(id, 'reserved', `Reserva registrada para ${reservation.guestName}.`)
    await persistMockTablesData()
    return HttpResponse.json(updatedTable)
  })),

  http.post('/api/tables/:id/cancel-reservation', withTablesMockErrorResponse(async ({ params }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })
    if (table.status !== 'reserved') return HttpResponse.json({ message: 'La mesa no tiene una reserva activa.' }, { status: 409 })

    const updatedTable = { ...table, status: 'available' as const, reservation: undefined, updatedAt: new Date().toISOString() }
    updateTableData(updatedTable)
    createActivity(id, 'reservationCancelled', 'Reserva cancelada.')
    await persistMockTablesData()
    return HttpResponse.json(updatedTable)
  })),

  http.post('/api/tables/:id/occupy', withTablesMockErrorResponse(async ({ params, request }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const body = await request.json() as OccupyTablePayload
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })
    if (table.status !== 'available' && table.status !== 'reserved') return HttpResponse.json({ message: 'Solo puedes ocupar una mesa disponible o reservada.' }, { status: 409 })
    if (body.partySize > table.capacity) return HttpResponse.json({ message: `La mesa admite hasta ${table.capacity} personas.` }, { status: 400 })
    if (!isActiveWaiter(body.assignedWaiterId)) return HttpResponse.json({ message: 'Selecciona un mesero activo.' }, { status: 400 })

    const updatedTable: RestaurantTable = {
      ...table,
      status: 'occupied',
      currentPartySize: body.partySize,
      assignedWaiterId: body.assignedWaiterId || table.assignedWaiterId,
      reservation: undefined,
      occupiedAt: new Date().toISOString(),
      notes: body.notes?.trim() || table.notes,
      updatedAt: new Date().toISOString(),
    }
    updateTableData(updatedTable)
    createActivity(id, 'occupied', body.guestName ? `Clientes sentados: ${body.guestName}.` : 'Clientes sentados.', updatedTable.assignedWaiterId)
    await persistMockTablesData()
    return HttpResponse.json(updatedTable)
  })),

  http.post('/api/tables/:id/start-cleaning', withTablesMockErrorResponse(async ({ params }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })
    if (table.status !== 'occupied') return HttpResponse.json({ message: 'Solo puedes enviar a limpieza una mesa ocupada.' }, { status: 409 })
    if (table.activeOrderReferences > 0) {
      return HttpResponse.json({ message: 'Esta mesa tiene pedidos activos. Finaliza o transfiere los pedidos antes de liberarla.' }, { status: 409 })
    }

    const updatedTable: RestaurantTable = {
      ...table,
      status: 'cleaning',
      currentPartySize: undefined,
      occupiedAt: undefined,
      cleaningStartedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    updateTableData(updatedTable)
    createActivity(id, 'cleaningStarted', 'Mesa enviada a limpieza.', table.assignedWaiterId)
    await persistMockTablesData()
    return HttpResponse.json(updatedTable)
  })),

  http.post('/api/tables/:id/finish-cleaning', withTablesMockErrorResponse(async ({ params }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })
    if (table.status !== 'cleaning') return HttpResponse.json({ message: 'Solo puedes finalizar limpieza desde una mesa en limpieza.' }, { status: 409 })

    const updatedTable: RestaurantTable = {
      ...table,
      status: 'available',
      cleaningStartedAt: undefined,
      currentPartySize: undefined,
      occupiedAt: undefined,
      activeOrderReferences: 0,
      updatedAt: new Date().toISOString(),
    }
    updateTableData(updatedTable)
    createActivity(id, 'cleaningFinished', 'Mesa disponible nuevamente.')
    await persistMockTablesData()
    return HttpResponse.json(updatedTable)
  })),

  http.delete('/api/tables/:id', withTablesMockErrorResponse(async ({ params }) => {
    await ensureMockTablesData()
    const { id } = params as { id: string }
    const table = ensureTable(id)

    if (!table) return HttpResponse.json({ message: 'Mesa no encontrada.' }, { status: 404 })
    if (table.activeOrderReferences > 0 || table.status === 'occupied' || table.status === 'reserved' || table.status === 'cleaning') {
      return HttpResponse.json({ message: 'No puedes eliminar una mesa con operaciones activas.' }, { status: 409 })
    }

    tablesData = tablesData.filter((entry) => entry.id !== id)
    createActivity(id, 'deleted', `Mesa ${table.code} eliminada.`)
    await persistMockTablesData()
    return new HttpResponse(null, { status: 204 })
  })),
]
