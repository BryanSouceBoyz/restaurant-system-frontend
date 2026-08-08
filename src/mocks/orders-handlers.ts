import { http, HttpResponse } from 'msw'
import type { HttpResponseResolver } from 'msw'
import type { MenuItem } from '../features/menu/types/menu-types'
import type {
  CreateOrderPayload,
  OrderLine,
  OrderSortBy,
  OrderSortDirection,
  OrderStatus,
  RestaurantOrder,
  UpdateOrderPayload,
  UpdateOrderStatusPayload,
} from '../features/orders/types/order-types'
import { ORDER_STATUSES } from '../features/orders/types/order-types'
import {
  calculateOrderStats,
  canTransitionOrder,
  isActiveOrder,
  normalizeOrderText,
  orderStatusLabels,
} from '../features/orders/utils/order-utils'
import type { RestaurantTable } from '../features/tables/types/table-types'
import { menuRepositorySeed } from './menu-seed'
import {
  ensureMockMenuRepository,
  getMockMenuCategoriesCache,
  getMockMenuItemsCache,
  getNextMenuCategoryCounterCache,
  getNextMenuItemCounterCache,
  replaceMockMenuRepositoryState,
} from './mock-menu-repository'
import {
  ensureMockOrdersRepository,
  getMockOrdersCache,
  getNextOrderActivityCounterCache,
  getNextOrderCounterCache,
  getNextOrderLineCounterCache,
  reloadMockOrdersRepository,
  replaceMockOrdersRepositoryState,
  resetMockOrdersRepository,
} from './mock-orders-repository'
import {
  ensureMockTablesRepository,
  getMockTableActivityCache,
  getMockTableAreasCache,
  getMockTablesCache,
  getNextTableActivityCounterCache,
  getNextTableAreaCounterCache,
  getNextTableCounterCache,
  getNextTableReservationCounterCache,
  replaceMockTablesRepositoryState,
} from './mock-tables-repository'
import { getMockUsersCache } from './mock-users-repository'
import { ordersRepositorySeed } from './orders-seed'
import { tablesRepositorySeed } from './tables-seed'

let ordersData: RestaurantOrder[] = []
let nextOrderCounter = ordersRepositorySeed.nextOrderCounter
let nextLineCounter = ordersRepositorySeed.nextLineCounter
let nextActivityCounter = ordersRepositorySeed.nextActivityCounter

const cloneOrders = (orders: RestaurantOrder[]) => orders.map((order) => ({
  ...order,
  items: order.items.map((item) => ({ ...item })),
  activity: order.activity.map((entry) => ({ ...entry })),
}))

const getMockFailureMessage = (error: unknown) => {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return 'No se pudo guardar el estado mock de pedidos porque IndexedDB no tiene espacio suficiente.'
  }

  if (error instanceof Error && (error.name === 'NotFoundError' || /object store/iu.test(error.message))) {
    return 'La base mock de pedidos tenía una estructura anterior. Recarga la página e inténtalo nuevamente.'
  }

  return 'No se pudo completar la operación mock de pedidos.'
}

const withOrdersMockErrorResponse = (resolver: HttpResponseResolver): HttpResponseResolver => async (info) => {
  try {
    return await resolver(info)
  } catch (error) {
    return HttpResponse.json({ message: getMockFailureMessage(error) }, { status: 500 })
  }
}

const syncOrdersCacheFromRepository = () => {
  ordersData = cloneOrders(getMockOrdersCache())
  nextOrderCounter = getNextOrderCounterCache()
  nextLineCounter = getNextOrderLineCounterCache()
  nextActivityCounter = getNextOrderActivityCounterCache()
}

const synchronizeActiveReferences = async () => {
  await ensureMockTablesRepository(tablesRepositorySeed)
  await ensureMockMenuRepository(menuRepositorySeed)

  const activeOrders = ordersData.filter((order) => isActiveOrder(order.status))
  const tables = getMockTablesCache().map((table) => ({
    ...table,
    activeOrderReferences: activeOrders.filter((order) => order.tableId === table.id).length,
  }))
  const menuItems = getMockMenuItemsCache().map((item) => ({
    ...item,
    activeOrderReferences: activeOrders.filter((order) => order.items.some((line) => line.menuItemId === item.id)).length,
  }))

  await replaceMockTablesRepositoryState({
    areas: getMockTableAreasCache(),
    tables,
    activity: getMockTableActivityCache(),
    nextAreaCounter: getNextTableAreaCounterCache(),
    nextTableCounter: getNextTableCounterCache(),
    nextActivityCounter: getNextTableActivityCounterCache(),
    nextReservationCounter: getNextTableReservationCounterCache(),
  })

  await replaceMockMenuRepositoryState({
    categories: getMockMenuCategoriesCache(),
    items: menuItems,
    nextCategoryCounter: getNextMenuCategoryCounterCache(),
    nextItemCounter: getNextMenuItemCounterCache(),
  })
}

const ensureMockOrdersData = async () => {
  await ensureMockOrdersRepository(ordersRepositorySeed)
  syncOrdersCacheFromRepository()
  await synchronizeActiveReferences()
}

const persistMockOrdersData = async () => {
  await replaceMockOrdersRepositoryState({
    orders: ordersData,
    nextOrderCounter,
    nextLineCounter,
    nextActivityCounter,
  })
  syncOrdersCacheFromRepository()
  await synchronizeActiveReferences()
}

export const resetMockOrdersData = async () => {
  await resetMockOrdersRepository(ordersRepositorySeed)
  syncOrdersCacheFromRepository()
  await synchronizeActiveReferences()
}

export const reloadMockOrdersData = async () => {
  await reloadMockOrdersRepository(ordersRepositorySeed)
  syncOrdersCacheFromRepository()
  await synchronizeActiveReferences()
}

export const getMockOrdersSnapshot = () => cloneOrders(ordersData)

const isOrderStatus = (value: string | null): value is OrderStatus => Boolean(value && ORDER_STATUSES.includes(value as OrderStatus))
const isSortBy = (value: string | null): value is OrderSortBy => (
  value === 'code' || value === 'createdAt' || value === 'updatedAt' || value === 'status' || value === 'total'
)
const isSortDirection = (value: string | null): value is OrderSortDirection => value === 'asc' || value === 'desc'

const getTable = (id: string): RestaurantTable | undefined => getMockTablesCache().find((table) => table.id === id)
const getMenuItem = (id: string): MenuItem | undefined => getMockMenuItemsCache().find((item) => item.id === id)

const validateOrderPayload = (payload: CreateOrderPayload | UpdateOrderPayload) => {
  const table = getTable(payload.tableId)
  if (!table) return 'Selecciona una mesa válida.'
  if (table.status !== 'occupied') return 'Solo puedes registrar pedidos para mesas ocupadas.'

  if (!payload.waiterId.trim()) return 'Selecciona un mesero.'
  const users = getMockUsersCache()
  const waiter = users.find((user) => user.id === payload.waiterId)
  if (users.length > 0 && (!waiter || waiter.role !== 'waiter' || waiter.status !== 'active')) {
    return 'Selecciona un mesero activo.'
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) return 'Agrega al menos un plato al pedido.'

  const seenMenuItems = new Set<string>()
  for (const line of payload.items) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 30) return 'Cada cantidad debe estar entre 1 y 30.'
    if (seenMenuItems.has(line.menuItemId)) return 'No repitas el mismo plato; ajusta su cantidad en una sola línea.'
    seenMenuItems.add(line.menuItemId)

    const item = getMenuItem(line.menuItemId)
    if (!item) return 'Uno de los platos seleccionados ya no existe.'
    if (item.status !== 'active' || item.availability !== 'available') return `${item.name} no está disponible para nuevos pedidos.`
    if ((line.notes?.trim().length ?? 0) > 160) return 'Las notas de un plato no pueden superar 160 caracteres.'
  }

  if ((payload.guestName?.trim().length ?? 0) > 80) return 'El nombre del cliente no puede superar 80 caracteres.'
  if ((payload.notes?.trim().length ?? 0) > 300) return 'Las notas generales no pueden superar 300 caracteres.'
  return ''
}

const buildOrderLines = (inputs: CreateOrderPayload['items']): OrderLine[] => inputs.map((input) => {
  const item = getMenuItem(input.menuItemId)
  if (!item) throw new Error('El plato seleccionado no existe.')
  const line: OrderLine = {
    id: `order-line-${nextLineCounter}`,
    menuItemId: item.id,
    itemName: item.name,
    unitPrice: item.price,
    quantity: input.quantity,
    notes: input.notes?.trim() || undefined,
    lineTotal: item.price * input.quantity,
  }
  nextLineCounter += 1
  return line
})

const createActivity = (
  action: RestaurantOrder['activity'][number]['action'],
  description: string,
  actorUserId?: string,
) => {
  const activity = {
    id: `order-activity-${nextActivityCounter}`,
    action,
    description,
    actorUserId,
    createdAt: new Date().toISOString(),
  }
  nextActivityCounter += 1
  return activity
}

const withTotals = (order: Omit<RestaurantOrder, 'subtotal' | 'total'>): RestaurantOrder => {
  const subtotal = order.items.reduce((sum, item) => sum + item.lineTotal, 0)
  return { ...order, subtotal, total: subtotal }
}

const statusDescription = (status: OrderStatus) => {
  if (status === 'sent') return 'Pedido enviado a cocina.'
  if (status === 'preparing') return 'Pedido marcado en preparación.'
  if (status === 'ready') return 'Pedido listo para servir.'
  if (status === 'served') return 'Pedido marcado como servido.'
  if (status === 'cancelled') return 'Pedido cancelado.'
  return `Estado cambiado a ${orderStatusLabels[status].toLowerCase()}.`
}

export const orderHandlers = [
  http.get('/api/orders/stats', withOrdersMockErrorResponse(async () => {
    await ensureMockOrdersData()
    return HttpResponse.json(calculateOrderStats(ordersData))
  })),

  http.get('/api/orders', withOrdersMockErrorResponse(async ({ request }) => {
    await ensureMockOrdersData()
    const url = new URL(request.url)
    const search = normalizeOrderText(url.searchParams.get('search') ?? '')
    const status = url.searchParams.get('status')
    const tableId = url.searchParams.get('tableId')
    const waiterId = url.searchParams.get('waiterId')
    const sortBy = url.searchParams.get('sortBy')
    const sortDirection = url.searchParams.get('sortDirection')

    let filtered = ordersData.filter((order) => {
      const table = getTable(order.tableId)
      const waiter = getMockUsersCache().find((user) => user.id === order.waiterId)
      const waiterName = waiter ? `${waiter.firstName} ${waiter.lastName}` : order.waiterId
      const matchesSearch = search
        ? [order.code, order.guestName ?? '', table?.code ?? '', table?.name ?? '', waiterName]
          .some((value) => normalizeOrderText(value).includes(search))
        : true
      const matchesStatus = isOrderStatus(status) ? order.status === status : true
      const matchesTable = tableId ? order.tableId === tableId : true
      const matchesWaiter = waiterId ? order.waiterId === waiterId : true
      return matchesSearch && matchesStatus && matchesTable && matchesWaiter
    })

    const selectedSortBy = isSortBy(sortBy) ? sortBy : 'updatedAt'
    const direction = isSortDirection(sortDirection) ? sortDirection : 'desc'
    filtered = [...filtered].sort((first, second) => {
      const comparison = selectedSortBy === 'total'
        ? first.total - second.total
        : String(first[selectedSortBy]).localeCompare(String(second[selectedSortBy]), 'es')
      return direction === 'asc' ? comparison : -comparison
    })

    return HttpResponse.json({ items: filtered, totalItems: filtered.length })
  })),

  http.get('/api/orders/:id', withOrdersMockErrorResponse(async ({ params }) => {
    await ensureMockOrdersData()
    const { id } = params as { id: string }
    const order = ordersData.find((entry) => entry.id === id)
    if (!order) return HttpResponse.json({ message: 'Pedido no encontrado.' }, { status: 404 })
    return HttpResponse.json(order)
  })),

  http.post('/api/orders', withOrdersMockErrorResponse(async ({ request }) => {
    await ensureMockOrdersData()
    const body = await request.json() as CreateOrderPayload
    const validationMessage = validateOrderPayload(body)
    if (validationMessage) return HttpResponse.json({ message: validationMessage }, { status: 400 })

    const now = new Date().toISOString()
    const items = buildOrderLines(body.items)
    const order = withTotals({
      id: `order-${nextOrderCounter}`,
      code: `ORD-${nextOrderCounter}`,
      tableId: body.tableId,
      waiterId: body.waiterId,
      guestName: body.guestName?.trim() || undefined,
      notes: body.notes?.trim() || undefined,
      status: 'draft',
      items,
      createdAt: now,
      updatedAt: now,
      activity: [createActivity('created', 'Pedido creado en borrador.', body.waiterId)],
    })
    nextOrderCounter += 1
    ordersData = [order, ...ordersData]
    await persistMockOrdersData()
    return HttpResponse.json(order, { status: 201 })
  })),

  http.put('/api/orders/:id', withOrdersMockErrorResponse(async ({ params, request }) => {
    await ensureMockOrdersData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateOrderPayload
    const current = ordersData.find((entry) => entry.id === id)
    if (!current) return HttpResponse.json({ message: 'Pedido no encontrado.' }, { status: 404 })
    if (current.status !== 'draft') return HttpResponse.json({ message: 'Solo puedes editar pedidos en borrador.' }, { status: 409 })

    const validationMessage = validateOrderPayload(body)
    if (validationMessage) return HttpResponse.json({ message: validationMessage }, { status: 400 })

    const items = buildOrderLines(body.items)
    const updated = withTotals({
      ...current,
      tableId: body.tableId,
      waiterId: body.waiterId,
      guestName: body.guestName?.trim() || undefined,
      notes: body.notes?.trim() || undefined,
      items,
      updatedAt: new Date().toISOString(),
      activity: [createActivity('updated', 'Pedido actualizado en borrador.', body.waiterId), ...current.activity],
    })
    ordersData = ordersData.map((entry) => (entry.id === id ? updated : entry))
    await persistMockOrdersData()
    return HttpResponse.json(updated)
  })),

  http.patch('/api/orders/:id/status', withOrdersMockErrorResponse(async ({ params, request }) => {
    await ensureMockOrdersData()
    const { id } = params as { id: string }
    const body = await request.json() as UpdateOrderStatusPayload
    const current = ordersData.find((entry) => entry.id === id)
    if (!current) return HttpResponse.json({ message: 'Pedido no encontrado.' }, { status: 404 })
    if (!isOrderStatus(body.status)) return HttpResponse.json({ message: 'Estado de pedido no válido.' }, { status: 400 })
    if (!canTransitionOrder(current.status, body.status)) {
      return HttpResponse.json(
        { message: `No puedes cambiar un pedido de ${orderStatusLabels[current.status]} a ${orderStatusLabels[body.status]}.` },
        { status: 409 },
      )
    }

    const now = new Date().toISOString()
    const updated: RestaurantOrder = {
      ...current,
      status: body.status,
      updatedAt: now,
      sentAt: body.status === 'sent' ? now : current.sentAt,
      servedAt: body.status === 'served' ? now : current.servedAt,
      cancelledAt: body.status === 'cancelled' ? now : current.cancelledAt,
      activity: [createActivity('statusChanged', statusDescription(body.status), body.actorUserId), ...current.activity],
    }
    ordersData = ordersData.map((entry) => (entry.id === id ? updated : entry))
    await persistMockOrdersData()
    return HttpResponse.json(updated)
  })),
]
